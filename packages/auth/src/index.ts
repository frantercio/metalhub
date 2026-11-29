import { prisma, prismaWithExtensions } from '@metalhub/db';
import { UserRole, VerificationStatus } from '@prisma/client';
import {
  registerSchema,
  loginSchema,
  smsLoginSchema,
  verifySmsSchema,
  refreshTokenSchema,
  magicLinkSchema,
  resetPasswordSchema,
  changePasswordSchema,
  type RegisterInput,
  type LoginInput,
  type SmsLoginInput,
  type VerifySmsInput,
  type RefreshTokenInput,
  type MagicLinkInput,
  type ResetPasswordInput,
  type ChangePasswordInput,
} from './schemas';
import {
  createTokenPair,
  verifyAccessToken,
  verifyRefreshToken,
  verifyMagicLinkToken,
  verifyResetToken,
  createMagicLinkToken,
  createResetPasswordToken,
  extractTokenFromHeader,
} from './tokens/jwt';
import {
  sendVerificationCode,
  verifyCode,
  sendNotification,
} from './sms/twilio';
import { hashPassword, verifyPassword, validatePasswordStrength, generateSecurePassword } from './password';
import { z } from 'zod';

export class AuthError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode = 400
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

export class AuthService {
  // ===== REGISTRATION =====
  async register(input: RegisterInput) {
    const data = registerSchema.parse(input);

    // Check if user exists
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email: data.email },
          { phone: data.phone },
        ],
      },
    });

    if (existingUser) {
      throw new AuthError(
        existingUser.email === data.email ? 'Email already registered' : 'Phone already registered',
        'USER_EXISTS',
        409
      );
    }

    // Validate password strength
    const strength = validatePasswordStrength(data.password);
    if (!strength.valid) {
      throw new AuthError(
        `Weak password: ${strength.feedback.join(', ')}`,
        'WEAK_PASSWORD',
        400
      );
    }

    // Hash password
    const passwordHash = await hashPassword(data.password);

    // Create user with profile
    const user = await prismaWithExtensions.user.createWithProfile({
      email: data.email,
      phone: data.phone,
      name: data.name,
      role: data.role,
    });

    // Update password hash (createWithProfile doesn't set it)
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash }, // We'll add this field to schema
    });

    // Handle invite code if provided
    if (data.inviteCode) {
      await this.processInviteCode(data.inviteCode, user.id);
    }

    // Generate tokens
    const tokens = await createTokenPair(
      user.id,
      user.email,
      user.phone,
      user.role
    );

    return {
      user: this.sanitizeUser(user),
      ...tokens,
    };
  }

  // ===== PASSWORD LOGIN =====
  async login(input: LoginInput) {
    const data = loginSchema.parse(input);

    // Find user by email or phone
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: data.identifier },
          { phone: data.identifier },
        ],
        isActive: true,
      },
      include: {
        professionalProfile: true,
        clientProfile: true,
        wallet: true,
        notificationPrefs: true,
      },
    });

    if (!user || !user.passwordHash) {
      throw new AuthError('Invalid credentials', 'INVALID_CREDENTIALS', 401);
    }

    // Verify password
    const valid = await verifyPassword(data.password, user.passwordHash);
    if (!valid) {
      throw new AuthError('Invalid credentials', 'INVALID_CREDENTIALS', 401);
    }

    // Check professional verification status
    if (user.role === 'PROFESSIONAL' && user.professionalProfile) {
      if (user.professionalProfile.verificationStatus !== 'APPROVED') {
        throw new AuthError(
          'Professional profile pending approval',
          'PROFILE_PENDING',
          403
        );
      }
    }

    // Update last login
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    // Generate tokens
    const tokens = await createTokenPair(
      user.id,
      user.email,
      user.phone,
      user.role
    );

    return {
      user: this.sanitizeUser(user),
      ...tokens,
    };
  }

  // ===== SMS LOGIN (Passwordless) =====
  async sendSmsLoginCode(input: SmsLoginInput) {
    const data = smsLoginSchema.parse(input);

    const user = await prisma.user.findUnique({
      where: { phone: data.phone },
    });

    if (!user || !user.isActive) {
      // Don't reveal if user exists
      return { success: true };
    }

    // Check professional verification
    if (user.role === 'PROFESSIONAL') {
      const profile = await prisma.professionalProfile.findUnique({
        where: { userId: user.id },
      });
      if (profile?.verificationStatus !== 'APPROVED') {
        throw new AuthError(
          'Professional profile pending approval',
          'PROFILE_PENDING',
          403
        );
      }
    }

    const result = await sendVerificationCode(data.phone);
    return result;
  }

  async verifySmsLoginCode(input: VerifySmsInput) {
    const data = verifySmsSchema.parse(input);

    const result = await verifyCode(data.phone, data.code);
    if (!result.success) {
      throw new AuthError('Invalid or expired code', 'INVALID_CODE', 401);
    }

    const user = await prisma.user.findUnique({
      where: { phone: data.phone },
      include: {
        professionalProfile: true,
        clientProfile: true,
        wallet: true,
        notificationPrefs: true,
      },
    });

    if (!user || !user.isActive) {
      throw new AuthError('User not found', 'USER_NOT_FOUND', 404);
    }

    // Update last login and phone verified
    await prisma.user.update({
      where: { id: user.id },
      data: {
        lastLoginAt: new Date(),
        phoneVerified: new Date(),
      },
    });

    const tokens = await createTokenPair(
      user.id,
      user.email,
      user.phone,
      user.role
    );

    return {
      user: this.sanitizeUser(user),
      ...tokens,
    };
  }

  // ===== MAGIC LINK (Email) =====
  async sendMagicLink(input: MagicLinkInput) {
    const data = magicLinkSchema.parse(input);

    const user = await prisma.user.findUnique({
      where: { email: data.email },
    });

    if (!user || !user.isActive) {
      // Don't reveal if user exists
      return { success: true };
    }

    const token = await createMagicLinkToken(user.id, user.email, data.redirectTo);
    const link = `${process.env.NEXT_PUBLIC_APP_URL}/auth/magic-link?token=${token}`;

    // TODO: Send email with link (using email service)
    console.log(`Magic link for ${user.email}: ${link}`);

    return { success: true };
  }

  async verifyMagicLink(token: string) {
    const payload = await verifyMagicLinkToken(token);
    if (!payload) {
      throw new AuthError('Invalid or expired magic link', 'INVALID_MAGIC_LINK', 401);
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      include: {
        professionalProfile: true,
        clientProfile: true,
        wallet: true,
        notificationPrefs: true,
      },
    });

    if (!user || !user.isActive) {
      throw new AuthError('User not found', 'USER_NOT_FOUND', 404);
    }

    // Update last login and email verified
    await prisma.user.update({
      where: { id: user.id },
      data: {
        lastLoginAt: new Date(),
        emailVerified: new Date(),
      },
    });

    const tokens = await createTokenPair(
      user.id,
      user.email,
      user.phone,
      user.role
    );

    const redirectTo = payload.redirectTo || `${process.env.NEXT_PUBLIC_APP_URL}/dashboard`;

    return {
      user: this.sanitizeUser(user),
      ...tokens,
      redirectTo,
    };
  }

  // ===== PASSWORD RESET =====
  async requestPasswordReset(email: string) {
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      // Don't reveal if user exists
      return { success: true };
    }

    const token = await createResetPasswordToken(user.id, user.email);
    const link = `${process.env.NEXT_PUBLIC_APP_URL}/auth/reset-password?token=${token}`;

    // TODO: Send email with link
    console.log(`Reset password link for ${user.email}: ${link}`);

    return { success: true };
  }

  async resetPassword(input: ResetPasswordInput) {
    const data = resetPasswordSchema.parse(input);

    const payload = await verifyResetToken(data.token);
    if (!payload) {
      throw new AuthError('Invalid or expired reset token', 'INVALID_RESET_TOKEN', 401);
    }

    const strength = validatePasswordStrength(data.password);
    if (!strength.valid) {
      throw new AuthError(
        `Weak password: ${strength.feedback.join(', ')}`,
        'WEAK_PASSWORD',
        400
      );
    }

    const passwordHash = await hashPassword(data.password);

    await prisma.user.update({
      where: { id: payload.sub },
      data: { passwordHash },
    });

    return { success: true };
  }

  // ===== CHANGE PASSWORD =====
  async changePassword(userId: string, input: ChangePasswordInput) {
    const data = changePasswordSchema.parse(input);

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || !user.passwordHash) {
      throw new AuthError('User not found or no password set', 'USER_NOT_FOUND', 404);
    }

    const valid = await verifyPassword(data.currentPassword, user.passwordHash);
    if (!valid) {
      throw new AuthError('Current password is incorrect', 'INVALID_CURRENT_PASSWORD', 401);
    }

    const strength = validatePasswordStrength(data.newPassword);
    if (!strength.valid) {
      throw new AuthError(
        `Weak password: ${strength.feedback.join(', ')}`,
        'WEAK_PASSWORD',
        400
      );
    }

    const newPasswordHash = await hashPassword(data.newPassword);

    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash: newPasswordHash },
    });

    return { success: true };
  }

  // ===== TOKEN REFRESH =====
  async refreshTokens(input: RefreshTokenInput) {
    const data = refreshTokenSchema.parse(input);

    const payload = await verifyRefreshToken(data.refreshToken);
    if (!payload) {
      throw new AuthError('Invalid or expired refresh token', 'INVALID_REFRESH_TOKEN', 401);
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub, isActive: true },
    });

    if (!user) {
      throw new AuthError('User not found or inactive', 'USER_NOT_FOUND', 404);
    }

    const tokens = await createTokenPair(
      user.id,
      user.email,
      user.phone,
      user.role
    );

    return tokens;
  }

  // ===== TOKEN VERIFICATION =====
  async verifyAccessToken(token: string) {
    const payload = await verifyAccessToken(token);
    if (!payload) {
      return null;
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub, isActive: true },
      include: {
        professionalProfile: { select: { id: true, verificationStatus: true, isAvailable: true } },
        clientProfile: { select: { id: true } },
      },
    });

    if (!user) return null;

    return {
      userId: user.id,
      email: user.email,
      phone: user.phone,
      role: user.role,
      professionalId: user.professionalProfile?.id,
      professionalStatus: user.professionalProfile?.verificationStatus,
      clientId: user.clientProfile?.id,
    };
  }

  // ===== INVITE CODES =====
  async processInviteCode(code: string, newUserId: string) {
    const invitation = await prisma.invitation.findUnique({
      where: { code, status: 'PENDING' },
      include: { inviter: true },
    });

    if (!invitation) {
      return false;
    }

    if (invitation.inviteeEmail && invitation.inviteeEmail !== (await prisma.user.findUnique({ where: { id: newUserId } }))?.email) {
      return false;
    }

    if (invitation.inviteePhone && invitation.inviteePhone !== (await prisma.user.findUnique({ where: { id: newUserId } }))?.phone) {
      return false;
    }

    await prisma.$transaction(async (tx) => {
      await tx.invitation.update({
        where: { id: invitation.id },
        data: { status: 'ACCEPTED', acceptedAt: new Date() },
      });

      // Reward inviter
      await tx.wallet.update({
        where: { userId: invitation.inviterId },
        data: {
          balance: { increment: invitation.rewardCoins },
          totalEarned: { increment: invitation.rewardCoins },
        },
      });

      await tx.transaction.create({
        data: {
          walletId: (await tx.wallet.findUnique({ where: { userId: invitation.inviterId } }))!.id,
          type: 'REFERRAL_BONUS',
          amount: invitation.rewardCoins,
          balanceAfter: (await tx.wallet.findUnique({ where: { userId: invitation.inviterId } }))!.balance + invitation.rewardCoins,
          status: 'COMPLETED',
          description: `Referral bonus for inviting new ${invitation.inviteeRole.toLowerCase()}`,
          referenceId: newUserId,
          referenceType: 'invitation',
        },
      });

      // Reward invitee
      await tx.wallet.update({
        where: { userId: newUserId },
        data: {
          balance: { increment: invitation.rewardCoins },
          totalEarned: { increment: invitation.rewardCoins },
        },
      });

      await tx.transaction.create({
        data: {
          walletId: (await tx.wallet.findUnique({ where: { userId: newUserId } }))!.id,
          type: 'BONUS',
          amount: invitation.rewardCoins,
          balanceAfter: (await tx.wallet.findUnique({ where: { userId: newUserId } }))!.balance + invitation.rewardCoins,
          status: 'COMPLETED',
          description: `Welcome bonus for joining via invitation`,
          referenceId: invitation.id,
          referenceType: 'invitation',
        },
      });
    });

    return true;
  }

  async createInvitation(inviterId: string, inviteeRole: UserRole, inviteeEmail?: string, inviteePhone?: string) {
    const code = generateSecurePassword(8).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);

    return prisma.invitation.create({
      data: {
        inviterId,
        inviteeEmail,
        inviteePhone,
        inviteeRole,
        code,
        rewardCoins: 50,
      },
    });
  }

  // ===== NOTIFICATIONS =====
  async notifyNewRequest(professionalId: string, category: string, location: string) {
    const pro = await prisma.professionalProfile.findUnique({
      where: { id: professionalId },
      include: { user: { include: { notificationPrefs: true } } },
    });

    if (!pro?.user?.notificationPrefs?.newRequest) return;

    return sendNotification(
      pro.userId,
      pro.user.phone,
      pro.user.notificationPrefs.whatsappEnabled,
      'newRequest',
      { category, location }
    );
  }

  async notifyNewQuote(clientId: string, professionalName: string, price: number) {
    const client = await prisma.clientProfile.findUnique({
      where: { id: clientId },
      include: { user: { include: { notificationPrefs: true } } },
    });

    if (!client?.user?.notificationPrefs?.newQuote) return;

    return sendNotification(
      client.userId,
      client.user.phone,
      client.user.notificationPrefs.whatsappEnabled,
      'newQuote',
      { professionalName, price }
    );
  }

  // ===== HELPERS =====
  private sanitizeUser(user: any) {
    const { passwordHash, ...sanitized } = user;
    return sanitized;
  }
}

export const authService = new AuthService();

// Middleware helper for Next.js API routes
export async function getAuthUser(authHeader: string | undefined) {
  const token = extractTokenFromHeader(authHeader);
  if (!token) return null;

  return authService.verifyAccessToken(token);
}

// Role guards
export function requireRole(...roles: UserRole[]) {
  return (user: Awaited<ReturnType<typeof getAuthUser>>) => {
    if (!user) throw new AuthError('Authentication required', 'UNAUTHORIZED', 401);
    if (!roles.includes(user.role)) throw new AuthError('Insufficient permissions', 'FORBIDDEN', 403);
    return user;
  };
}

export const requireAuth = requireRole('CLIENT', 'PROFESSIONAL', 'ADMIN');
export const requireClient = requireRole('CLIENT', 'ADMIN');
export const requireProfessional = requireRole('PROFESSIONAL', 'ADMIN');
export const requireAdmin = requireRole('ADMIN');