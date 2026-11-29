import { hash, compare, genSalt } from 'bcryptjs';

const SALT_ROUNDS = 12;

export async function hashPassword(password: string): Promise<string> {
  const salt = await genSalt(SALT_ROUNDS);
  return hash(password, salt);
}

export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
  return compare(password, hashedPassword);
}

export function validatePasswordStrength(password: string): {
  valid: boolean;
  score: number;
  feedback: string[];
} {
  const feedback: string[] = [];
  let score = 0;

  if (password.length >= 8) score++;
  else feedback.push('Mínimo 8 caracteres');

  if (password.length >= 12) score++;
  else if (password.length >= 10) feedback.push('Considere 12+ caracteres para mais segurança');

  if (/[A-Z]/.test(password)) score++;
  else feedback.push('Adicione letra maiúscula');

  if (/[a-z]/.test(password)) score++;
  else feedback.push('Adicione letra minúscula');

  if (/[0-9]/.test(password)) score++;
  else feedback.push('Adicione número');

  if (/[^A-Za-z0-9]/.test(password)) score++;
  else feedback.push('Adicione caractere especial (!@#$%^&*)');

  // Check for common patterns
  if (/(.)\1{2,}/.test(password)) {
    score = Math.max(0, score - 1);
    feedback.push('Evite caracteres repetidos');
  }

  if (/123|abc|qwe/i.test(password)) {
    score = Math.max(0, score - 1);
    feedback.push('Evite sequências comuns');
  }

  return {
    valid: score >= 4,
    score: Math.min(score, 5),
    feedback,
  };
}

export function generateSecurePassword(length = 16): string {
  const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const lowercase = 'abcdefghijklmnopqrstuvwxyz';
  const numbers = '0123456789';
  const symbols = '!@#$%^&*_-+=';
  const all = uppercase + lowercase + numbers + symbols;

  let password = '';
  password += uppercase[Math.floor(Math.random() * uppercase.length)];
  password += lowercase[Math.floor(Math.random() * lowercase.length)];
  password += numbers[Math.floor(Math.random() * numbers.length)];
  password += symbols[Math.floor(Math.random() * symbols.length)];

  for (let i = 4; i < length; i++) {
    password += all[Math.floor(Math.random() * all.length)];
  }

  // Shuffle
  return password.split('').sort(() => Math.random() - 0.5).join('');
}