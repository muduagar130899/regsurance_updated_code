import { sendEmail } from './coreSetup/baseEmailService';
import { dataCleanupConfirmationTemplate } from '../emailTemplates';
import { GLOBAL_ENV } from '../config/env';

export const sendDataCleanupConfirmation = async (
  toEmail: string,
  recordsProcessed: number,
): Promise<void> => {
  const FROM = `RegSurance System <${GLOBAL_ENV.EMAIL.USER}>`;
  const SUBJECT = `RegSurance Data Cleanup Completed - ${recordsProcessed} Records Processed`;
  const TEXT = `Hello,\n\nPlease find the attached RegSurance Data Cleanup Report.`;

  try {
    const emailOptions = {
      from: FROM,
      to: toEmail,
      subject: SUBJECT,
      text: TEXT,
      html: dataCleanupConfirmationTemplate(recordsProcessed),
    };

    await sendEmail(emailOptions);

    console.log('Cleanup completion email sent successfully');
  } catch (error) {
    console.error('Error sending data cleanup confirmation email:: ', error);

    throw error;
  }
};
