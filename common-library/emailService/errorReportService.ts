import { sendEmail } from './coreSetup/baseEmailService';
import { errorReportTemplate } from '../emailTemplates';
import { GLOBAL_ENV } from '../config/env';

interface ErrorReportEmailOptions {
  toEmail: string;
  excelBuffer: Buffer;
  recipientName?: string;
}

export const sendErrorReportEmail = async ({
  toEmail,
  excelBuffer,
  recipientName
}: ErrorReportEmailOptions): Promise<void> => {

  const FROM = `RegSurance System <${GLOBAL_ENV.EMAIL.USER}>`;
  const SUBJECT = 'Packaging Data Processing Complete – Review Required';

  try {
    const emailOptions = {
      from: FROM,
      to: toEmail,
      subject: SUBJECT,
      html: errorReportTemplate({
        recipientName
      }),
      attachments: [
        {
          filename: `regsurance_validation_report_${new Date().toISOString().split('T')[0]}.xlsx`,
          content: excelBuffer,
          contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        },
      ],
    };

    await sendEmail(emailOptions);

    console.log('Error report email sent successfully');
  } catch (error) {
    console.error('Error sending error report email:: ', error);

    throw error;
  }
};
