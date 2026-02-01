import { sendEmail } from "./coreSetup/baseEmailService";
import { accountCreationTemplate } from "../emailTemplates";
import { GLOBAL_ENV } from "../config/env";

interface AccountCreationEmailOptions {
  toEmail: string;
  recipientName: string;
  invitedByName?: string;
}

export const sendAccountCreationEmail = async ({
  toEmail,
  recipientName,
  invitedByName
}: AccountCreationEmailOptions): Promise<void> => {
  const FROM = `RegSurance Onboarding <${GLOBAL_ENV.EMAIL.USER}>`;
  const supplierName = invitedByName || "RegSurance Team";
  const SUBJECT = `Access to Packaging Data - Invitation from ${supplierName}`;

  try {
    await sendEmail({
      from: FROM,
      to: toEmail,
      subject: SUBJECT,
      html: accountCreationTemplate({
        recipientName,
        invitedByName
      }),
    });

    console.log("Account creation email sent successfully");
  } catch (error) {
    console.error("Error sending account creation email:: ", error);
    throw error;
  }
};
