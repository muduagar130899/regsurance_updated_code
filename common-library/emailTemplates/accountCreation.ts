import { GLOBAL_ENV } from '../config/env';
import { AccountCreationTemplateParams } from '../types/';

const BASE_URL = GLOBAL_ENV.ENV.BASE_URL;

export const accountCreationTemplate = ({
  recipientName,
  invitedByName
}: AccountCreationTemplateParams): string => {
  const safeInviter = invitedByName || "RegSurance Team";

  return `
    <!DOCTYPE html>
    <html lang="en">
        <head>
            <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
            <meta name="viewport" content="width=device-width, initial-scale=1.0" />
            <title>Access to Packaging Data – Invitation from ${safeInviter}</title>
        </head>
        <body style="margin:0;padding:0;background-color:#f6f8fb;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f6f8fb;">
                <tr>
                    <td align="center" style="padding:24px;">
                        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:12px;box-shadow:0 2px 8px rgba(16,24,40,0.06);">
                            <tr>
                                <td style="padding:16px 24px 0 24px;color:#374151;font-family:Inter,Segoe UI,Roboto,Helvetica,Arial,sans-serif;font-size:14px;line-height:22px;">
                                    Hi,
                                    <br /><br />
                                    You have been invited by ${safeInviter} to access their packaging data through RegSurance.
                                    <br /><br />
                                    This access allows you to view and download the packaging-related information shared with you by ${safeInviter} in a secure environment.
                                    <br /><br />
                                    To proceed, please use the link below to log in and access the data:
                                </td>
                            </tr>
                            <tr>
                                <td style="padding:24px 24px 0 24px;text-align:center;">
                                    <a href="${ BASE_URL }/dashboard" style="display:inline-block;padding:12px 24px;background:#3b82f6;color:#ffffff;text-decoration:none;border-radius:8px;font-family:Inter,Segoe UI,Roboto,Helvetica,Arial,sans-serif;font-weight:600;font-size:14px;">
                                        Click here to log in and access the packaging data
                                    </a>
                                </td>
                            </tr>
                            <tr>
                                <td style="padding:24px 24px 0 24px;color:#374151;font-family:Inter,Segoe UI,Roboto,Helvetica,Arial,sans-serif;font-size:14px;line-height:22px;">
                                    If you already have a RegSurance account, you can sign in using your existing credentials. If not, you will be guided through a short setup process.
                                    <br /><br />
                                    If you have any questions regarding the data, please contact your usual point of contact at ${safeInviter}.
                                </td>
                            </tr>
                            <tr>
                                <td style="padding:24px 24px 0 24px;color:#374151;font-family:Inter,Segoe UI,Roboto,Helvetica,Arial,sans-serif;font-size:14px;line-height:22px;">
                                    Kind regards,<br />
                                    The RegSurance Team
                                </td>
                            </tr>
                            <tr>
                                <td style="padding:24px;text-align:center;color:#9ca3af;font-family:Inter,Segoe UI,Roboto,Helvetica,Arial,sans-serif;font-size:12px;">
                                    © ${new Date().getFullYear()} RegSurance. All rights reserved.
                                </td>
                            </tr>
                        </table>
                    </td>
                </tr>
            </table>
            <div style="display:none;max-height:0;overflow:hidden;">Access to Packaging Data – Invitation from ${safeInviter}</div>
        </body>
    </html>
  `;
};
