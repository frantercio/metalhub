import { prisma } from '@metalhub/db';
import { UserRole, NotificationType } from '@prisma/client';
import nodemailer from 'nodemailer';

const EMAIL_FROM = process.env.EMAIL_FROM || 'MetalHub <noreply@metalhub.com.br>';
const EMAIL_HOST = process.env.EMAIL_HOST || 'smtp.mailtrap.io';
const EMAIL_PORT = parseInt(process.env.EMAIL_PORT || '2525');
const EMAIL_USER = process.env.EMAIL_USER;
const EMAIL_PASS = process.env.EMAIL_PASS;

let transporter: nodemailer.Transporter | null = null;

function getTransporter(): nodemailer.Transporter {
  if (!transporter) {
    if (!EMAIL_USER || !EMAIL_PASS) {
      console.warn('Email credentials not configured, using console transport');
      return nodemailer.createTransport({
        streamTransport: true,
        newline: 'unix',
        buffer: true,
      } as any);
    }

    transporter = nodemailer.createTransport({
      host: EMAIL_HOST,
      port: EMAIL_PORT,
      secure: EMAIL_PORT === 465,
      auth: { user: EMAIL_USER, pass: EMAIL_PASS },
    });
  }
  return transporter;
}

export enum NotificationType {
  NEW_REQUEST = 'NEW_REQUEST',
  NEW_QUOTE = 'NEW_QUOTE',
  QUOTE_ACCEPTED = 'QUOTE_ACCEPTED',
  QUOTE_REJECTED = 'QUOTE_REJECTED',
  MESSAGE = 'MESSAGE',
  JOB_STARTED = 'JOB_STARTED',
  JOB_COMPLETED = 'JOB_COMPLETED',
  MILESTONE_REACHED = 'MILESTONE_REACHED',
  PAYMENT_RECEIVED = 'PAYMENT_RECEIVED',
  PAYOUT_COMPLETED = 'PAYOUT_COMPLETED',
  REVIEW_RECEIVED = 'REVIEW_RECEIVED',
  VERIFICATION_APPROVED = 'VERIFICATION_APPROVED',
  VERIFICATION_REJECTED = 'VERIFICATION_REJECTED',
  WEEKLY_DIGEST = 'WEEKLY_DIGEST',
  SYSTEM_ANNOUNCEMENT = 'SYSTEM_ANNOUNCEMENT',
}

export interface NotificationPayload {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, unknown>;
  priority?: 'low' | 'normal' | 'high' | 'urgent';
  channels?: ('email' | 'push' | 'sms' | 'whatsapp')[];
}

export interface EmailTemplate {
  subject: string;
  html: string;
  text: string;
}

export class NotificationService {
  private emailTemplates: Map<NotificationType, (data: Record<string, unknown>) => EmailTemplate> = new Map();

  constructor() {
    this.registerTemplates();
  }

  private registerTemplates() {
    this.emailTemplates.set(NotificationType.NEW_REQUEST, (data) => ({
      subject: `🔔 Novo pedido: ${data.category} em ${data.location}`,
      html: `
        <h2>Novo pedido disponível</h2>
        <p>Olá, há um novo pedido que corresponde ao seu perfil:</p>
        <ul>
          <li><strong>Categoria:</strong> ${data.category}</li>
          <li><strong>Localização:</strong> ${data.location}</li>
          <li><strong>Urgência:</strong> ${data.urgency}</li>
          <li><strong>Orçamento:</strong> ${data.budget}</li>
        </ul>
        <p><a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard/requests/${data.requestId}" style="background:#f97316;color:white;padding:12px 24px;border-radius:8px;text-decoration:none;">Ver pedido</a></p>
      `,
      text: `Novo pedido: ${data.category} em ${data.location}. Acesse ${process.env.NEXT_PUBLIC_APP_URL}/dashboard/requests/${data.requestId}`,
    }));

    this.emailTemplates.set(NotificationType.NEW_QUOTE, (data) => ({
      subject: `💰 Novo orçamento recebido: R$ ${data.price}`,
      html: `
        <h2>Novo orçamento</h2>
        <p>O profissional <strong>${data.professionalName}</strong> enviou um orçamento para seu pedido:</p>
        <ul>
          <li><strong>Valor:</strong> R$ ${data.price}</li>
          <li><strong>Prazo:</strong> ${data.duration} dias</li>
        </ul>
        <p><a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard/requests/${data.requestId}/quotes" style="background:#f97316;color:white;padding:12px 24px;border-radius:8px;text-decoration:none;">Ver orçamento</a></p>
      `,
      text: `Novo orçamento de ${data.professionalName}: R$ ${data.price}. Acesse ${process.env.NEXT_PUBLIC_APP_URL}/dashboard/requests/${data.requestId}/quotes`,
    }));

    this.emailTemplates.set(NotificationType.QUOTE_ACCEPTED, (data) => ({
      subject: `✅ Seu orçamento foi aceito!`,
      html: `
        <h2>Parabéns! Seu orçamento foi aceito</h2>
        <p>O cliente <strong>${data.clientName}</strong> aceitou seu orçamento para o pedido <strong>${data.requestTitle}</strong>.</p>
        <p>Entre em contato para alinhar os detalhes de início.</p>
        <p><a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard/requests/${data.requestId}" style="background:#f97316;color:white;padding:12px 24px;border-radius:8px;text-decoration:none;">Ver pedido</a></p>
      `,
      text: `Seu orçamento foi aceito por ${data.clientName}. Acesse ${process.env.NEXT_PUBLIC_APP_URL}/dashboard/requests/${data.requestId}`,
    }));

    this.emailTemplates.set(NotificationType.PAYMENT_RECEIVED, (data) => ({
      subject: `💚 Pagamento recebido: R$ ${data.amount}`,
      html: `
        <h2>Pagamento confirmado</h2>
        <p>Você recebeu um pagamento de <strong>R$ ${data.amount}</strong>.</p>
        <p>Seu saldo atual: <strong>R$ ${data.newBalance}</strong></p>
        <p><a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard/wallet" style="background:#f97316;color:white;padding:12px 24px;border-radius:8px;text-decoration:none;">Ver carteira</a></p>
      `,
      text: `Pagamento de R$ ${data.amount} recebido. Saldo: R$ ${data.newBalance}. Acesse ${process.env.NEXT_PUBLIC_APP_URL}/dashboard/wallet`,
    }));

    this.emailTemplates.set(NotificationType.REVIEW_RECEIVED, (data) => ({
      subject: `⭐ Nova avaliação: ${data.rating}/5 estrelas`,
      html: `
        <h2>Nova avaliação recebida</h2>
        <p>Você recebeu uma avaliação de <strong>${data.rating}/5 estrelas</strong>.</p>
        <p><em>"${data.comment}"</em></p>
        <p><a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard/profile/reviews" style="background:#f97316;color:white;padding:12px 24px;border-radius:8px;text-decoration:none;">Ver avaliação</a></p>
      `,
      text: `Nova avaliação: ${data.rating}/5 estrelas. "${data.comment}". Acesse ${process.env.NEXT_PUBLIC_APP_URL}/dashboard/profile/reviews`,
    }));

    this.emailTemplates.set(NotificationType.VERIFICATION_APPROVED, (data) => ({
      subject: `✅ Perfil profissional aprovado!`,
      html: `
        <h2>Parabéns! Seu perfil foi aprovado</h2>
        <p>Seu perfil profissional foi verificado e está agora ativo na plataforma.</p>
        <p>Você já pode começar a receber pedidos e enviar orçamentos.</p>
        <p><a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard/profile" style="background:#f97316;color:white;padding:12px 24px;border-radius:8px;text-decoration:none;">Ver perfil</a></p>
      `,
      text: `Perfil aprovado! Acesse ${process.env.NEXT_PUBLIC_APP_URL}/dashboard/profile`,
    }));
  }

  async sendNotification(payload: NotificationPayload) {
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      include: { notificationPrefs: true },
    });

    if (!user || !user.isActive) {
      console.warn(`User ${payload.userId} not found or inactive`);
      return;
    }

    const prefs = user.notificationPrefs || {};
    const channels = payload.channels || ['email', 'push'];

    const results = await Promise.allSettled([
      channels.includes('email') && prefs.emailEnabled !== false ? this.sendEmail(user, payload) : Promise.resolve({ skipped: true }),
      channels.includes('push') && prefs.pushEnabled !== false ? this.sendPush(user, payload) : Promise.resolve({ skipped: true }),
      channels.includes('sms') && prefs.smsEnabled !== false ? this.sendSms(user, payload) : Promise.resolve({ skipped: true }),
    ]);

    return results.map((r, i) => ({
      channel: channels[i],
      status: r.status === 'fulfilled' ? 'sent' : 'failed',
      error: r.status === 'rejected' ? r.reason.message : null,
    }));
  }

  private async sendEmail(user: any, payload: NotificationPayload) {
    const templateFn = this.emailTemplates.get(payload.type);
    if (!templateFn) {
      console.warn(`No email template for ${payload.type}`);
      return;
    }

    const template = templateFn(payload.data || {});
    const transporter = getTransporter();

    await transporter.sendMail({
      from: EMAIL_FROM,
      to: user.email,
      subject: template.subject,
      html: template.html,
      text: template.text,
    });
  }

  private async sendPush(user: any, payload: NotificationPayload) {
    const tokens = await prisma.pushToken.findMany({
      where: { userId: user.id, active: true },
    });

    if (tokens.length === 0) return;

    // In production, use Expo Push, Firebase FCM, or OneSignal
    // For now, just log
    console.log(`[PUSH] To ${tokens.length} devices:`, payload.title, payload.message);
  }

  private async sendSms(user: any, payload: NotificationPayload) {
    if (!user.phone) return;

    // Use Twilio or Zenvia
    // For now, just log
    console.log(`[SMS] To ${user.phone}:`, payload.title);
  }

  // Convenience methods for common notifications
  async notifyNewRequest(professionalId: string, data: {
    category: string;
    location: string;
    urgency: string;
    budget: string;
    requestId: string;
  }) {
    return this.sendNotification({
      userId: professionalId,
      type: NotificationType.NEW_REQUEST,
      title: `Novo pedido: ${data.category}`,
      message: `${data.category} em ${data.location} - ${data.urgency}`,
      data: { ...data, category: data.category, location: data.location },
      priority: data.urgency === 'EMERGENCY' ? 'urgent' : 'high',
    });
  }

  async notifyNewQuote(clientId: string, data: {
    professionalName: string;
    price: number;
    duration: number;
    requestId: string;
  }) {
    return this.sendNotification({
      userId: clientId,
      type: NotificationType.NEW_QUOTE,
      title: `Novo orçamento: R$ ${data.price.toLocaleString('pt-BR')}`,
      message: `${data.professionalName} enviou orçamento de R$ ${data.price.toLocaleString('pt-BR')}`,
      data,
      priority: 'normal',
    });
  }

  async notifyQuoteAccepted(professionalId: string, data: {
    clientName: string;
    requestTitle: string;
    requestId: string;
  }) {
    return this.sendNotification({
      userId: professionalId,
      type: NotificationType.QUOTE_ACCEPTED,
      title: 'Orçamento aceito!',
      message: `${data.clientName} aceitou seu orçamento`,
      data,
      priority: 'high',
    });
  }

  async notifyPaymentReceived(userId: string, data: {
    amount: number;
    newBalance: number;
    description: string;
  }) {
    return this.sendNotification({
      userId,
      type: NotificationType.PAYMENT_RECEIVED,
      title: `Pagamento recebido: R$ ${data.amount.toLocaleString('pt-BR')}`,
      message: `Você recebeu R$ ${data.amount.toLocaleString('pt-BR')} - ${data.description}`,
      data,
      priority: 'normal',
    });
  }

  async notifyReviewReceived(professionalId: string, data: {
    rating: number;
    comment?: string;
    clientName: string;
  }) {
    return this.sendNotification({
      userId: professionalId,
      type: NotificationType.REVIEW_RECEIVED,
      title: `Nova avaliação: ${data.rating}/5 ⭐`,
      message: `${data.clientName} avaliou você com ${data.rating} estrelas`,
      data,
      priority: 'normal',
    });
  }

  async notifyVerificationApproved(userId: string) {
    return this.sendNotification({
      userId,
      type: NotificationType.VERIFICATION_APPROVED,
      title: 'Perfil aprovado!',
      message: 'Seu perfil profissional foi verificado e está ativo',
      data: {},
      priority: 'high',
    });
  }

  async sendWeeklyDigest(userId: string, data: {
    newRequests: number;
    newQuotes: number;
    completedJobs: number;
    earnings: number;
  }) {
    const user = await prisma.user.findUnique({ where: { id: userId }, include: { notificationPrefs: true } });
    if (!user || !user.notificationPrefs?.weeklyDigest) return;

    return this.sendNotification({
      userId,
      type: NotificationType.WEEKLY_DIGEST,
      title: 'Seu resumo semanal MetalHub',
      message: `${data.newRequests} novos pedidos, ${data.newQuotes} orçamentos, ${data.completedJobs} jobs concluídos`,
      data,
      priority: 'low',
      channels: ['email'],
    });
  }
}

export const notificationService = new NotificationService();