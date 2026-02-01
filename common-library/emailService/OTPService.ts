import { sendEmail } from './coreSetup/baseEmailService';
import { OTPVerificationTemplate } from '../emailTemplates';
import { GLOBAL_ENV } from '../config/env';

export const sendOTPEmail = async (email: string, otp: string): Promise<boolean> => {
  const FROM: string = `RegSurance <${GLOBAL_ENV.EMAIL.USER}>`;
  const SUBJECT: string = 'RegSurance Login OTP — Expires in 10 Minutes';
  const TEXT: string = `Hello,\n\nYour RegSurance verification code is: ${otp}\nThis code will expire in 10 minutes.\nIf you did not request this code, please ignore this email.\n\nRegards,\nThe RegSurance Team`;

  try {
    const emailOptions = {
      from: FROM,
      to: email,
      subject: SUBJECT,
      text: TEXT,
      html: OTPVerificationTemplate(otp),
    };

    await sendEmail(emailOptions);

    console.log('OTP email sent successfully');

    return true;
  } catch (error) {
    console.error('Error sending OTP email:: ', error);

    throw error;
  }
};
