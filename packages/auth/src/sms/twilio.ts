import twilio from 'twilio';
import { phoneSchema } from '../schemas';

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const verifySid = process.env.TWILIO_VERIFY_SID;
const messagingServiceSid = process.env.TWILIO_MESSAGING_SERVICE_SID;
const fromNumber = process.env.TWILIO_FROM_NUMBER;

let client: twilio.Twilio | null = null;
let verifyClient: twilio.Verify | null = null;

export function getTwilioClient(): twilio.Twilio {
  if (!client) {
    if (!accountSid || !authToken) {
      throw new Error('Twilio credentials not configured');
    }
    client = twilio(accountSid, authToken);
  }
  return client;
}

export function getVerifyClient() {
  if (!verifyClient) {
    if (!accountSid || !authToken || !verifySid) {
      throw new Error('Twilio Verify not configured');
    }
    const twilioClient = getTwilioClient();
    verifyClient = twilioClient.verify.v2.services(verifySid);
  }
  return verifyClient;
}

export interface SmsResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

export interface VerificationResult {
  success: boolean;
  status?: string;
  error?: string;
}

/**
 * Send verification code via Twilio Verify (recommended for login)
 */
export async function sendVerificationCode(phone: string): Promise<VerificationResult> {
  try {
    const formattedPhone = phoneSchema.parse(phone);
    const verify = getVerifyClient();

    const verification = await verify.verifications.create({
      to: formattedPhone,
      channel: 'sms',
      locale: 'pt-BR',
    });

    return {
      success: true,
      status: verification.status,
    };
  } catch (error) {
    console.error('Twilio Verify error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to send verification code',
    };
  }
}

/**
 * Verify code via Twilio Verify
 */
export async function verifyCode(phone: string, code: string): Promise<VerificationResult> {
  try {
    const formattedPhone = phoneSchema.parse(phone);
    const verify = getVerifyClient();

    const verification = await verify.verificationChecks.create({
      to: formattedPhone,
      code,
    });

    return {
      success: verification.valid,
      status: verification.status,
    };
  } catch (error) {
    console.error('Twilio Verify check error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to verify code',
    };
  }
}

/**
 * Send custom SMS via Twilio Messaging Service (for notifications)
 */
export async function sendSms(to: string, body: string): Promise<SmsResult> {
  try {
    const formattedTo = phoneSchema.parse(to);
    const twilioClient = getTwilioClient();

    const message = await twilioClient.messages.create({
      body,
      messagingServiceSid: messagingServiceSid,
      to: formattedTo,
    });

    return {
      success: true,
      messageId: message.sid,
    };
  } catch (error) {
    console.error('Twilio SMS error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to send SMS',
    };
  }
}

/**
 * Send WhatsApp message via Twilio
 */
export async function sendWhatsApp(to: string, body: string): Promise<SmsResult> {
  try {
    const formattedTo = phoneSchema.parse(to);
    const twilioClient = getTwilioClient();

    const message = await twilioClient.messages.create({
      from: 'whatsapp:+14155238886', // Twilio sandbox number
      body,
      to: `whatsapp:${formattedTo}`,
    });

    return {
      success: true,
      messageId: message.sid,
    };
  } catch (error) {
    console.error('Twilio WhatsApp error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to send WhatsApp',
    };
  }
}

/**
 * Send templated notification (SMS + WhatsApp if opted in)
 */
export interface NotificationTemplate {
  newRequest: (data: { category: string; location: string }) => string;
  newQuote: (data: { professionalName: string; price: number }) => string;
  quoteAccepted: (data: { clientName: string }) => string;
  jobUpdate: (data: { title: string; status: string }) => string;
  paymentReceived: (data: { amount: number }) => string;
  reviewReceived: (data: { rating: number }) => string;
}

export const notificationTemplates: NotificationTemplate = {
  newRequest: ({ category, location }) =>
    `🔔 MetalHub: Novo pedido de ${category} em ${location}. Acesse o app para ver detalhes.`,
  newQuote: ({ professionalName, price }) =>
    `💰 MetalHub: ${professionalName} enviou orçamento de R$ ${price.toLocaleString('pt-BR')}. Confira no app.`,
  quoteAccepted: ({ clientName }) =>
    `✅ MetalHub: ${clientName} aceitou seu orçamento! Entre em contato para alinhar detalhes.`,
  jobUpdate: ({ title, status }) =>
    `📋 MetalHub: Atualização no "${title}" - Status: ${status}.`,
  paymentReceived: ({ amount }) =>
    `💚 MetalHub: Recebimento confirmado de R$ ${amount.toLocaleString('pt-BR')}. Saldo atualizado.`,
  reviewReceived: ({ rating }) =>
    `⭐ MetalHub: Nova avaliação ${rating}/5 estrelas! Verifique seu perfil.`,
};

export async function sendNotification(
  userId: string,
  phone: string,
  whatsappOptIn: boolean,
  template: keyof NotificationTemplate,
  data: Record<string, unknown>
) {
  const message = notificationTemplates[template](data as any);

  // Send SMS
  const smsResult = await sendSms(phone, message);

  // Send WhatsApp if opted in
  let whatsappResult: SmsResult = { success: false };
  if (whatsappOptIn) {
    whatsappResult = await sendWhatsApp(phone, message);
  }

  return { sms: smsResult, whatsapp: whatsappResult };
}