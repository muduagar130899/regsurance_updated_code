import { GLOBAL_ENV } from '../config/env';
import { ErrorReportTemplateParams } from '../types/';

const BASE_URL = GLOBAL_ENV.ENV.BASE_URL;

export const errorReportTemplate = ({
  recipientName
}: ErrorReportTemplateParams): string => {
  const safeRecipient = recipientName || "User";

  return `
    <!DOCTYPE html>
    <html lang="en">
        <head>
            <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
            <meta name="viewport" content="width=device-width, initial-scale=1.0" />
            <title>Packaging Data Processing Complete - Review Required</title>
        </head>
        <body style="margin:0;padding:0;background-color:#f6f8fb;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f6f8fb;">
                <tr>
                    <td align="center" style="padding:24px;">
                        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:12px;box-shadow:0 2px 8px rgba(16,24,40,0.06);">
                            <tr>
                                <td style="padding:16px 24px 0 24px;color:#374151;font-family:Inter,Segoe UI,Roboto,Helvetica,Arial,sans-serif;font-size:14px;line-height:22px;">
                                    Dear ${safeRecipient},
                                    <br /><br />
                                    Your packaging data upload has been successfully processed and is now available on the platform powered by RegSurance. You can log in to search and review the uploaded records.
                                </td>
                            </tr>
                            <tr>
                                <td style="padding:24px 24px 0 24px;text-align:center;">
                                    <a href="${BASE_URL}/dashboard" style="display:inline-block;padding:12px 24px;background:#3b82f6;color:#ffffff;text-decoration:none;border-radius:8px;font-family:Inter,Segoe UI,Roboto,Helvetica,Arial,sans-serif;font-weight:600;font-size:14px;">
                                        Click here to log in
                                    </a>
                                </td>
                            </tr>
                            <tr>
                                <td style="padding:24px 24px 0 24px;color:#374151;font-family:Inter,Segoe UI,Roboto,Helvetica,Arial,sans-serif;font-size:14px;line-height:22px;">
                                    <strong>Action recommended: Review missing data</strong>
                                    <br /><br />
                                    As part of the processing, we identified data points that are still missing or incomplete. An Error Report is attached to this email, highlighting the specific fields that require your attention.
                                    <br /><br />
                                    Some missing fields are marked as <strong>Critical</strong> because they are especially important from an EPR and PPWR compliance perspective. We strongly recommend addressing these Critical gaps first to ensure your dataset is fit for downstream reporting and compliance workflows.
                                </td>
                            </tr>
                            <tr>
                                <td style="padding:24px 24px 0 24px;color:#374151;font-family:Inter,Segoe UI,Roboto,Helvetica,Arial,sans-serif;font-size:14px;line-height:22px;">
                                    <strong>Next steps</strong>
                                    <br />
                                    <ul style="margin:8px 0;padding-left:20px;color:#374151;">
                                        <li>Open the attached Error Report</li>
                                        <li>Prioritise fields marked Critical</li>
                                        <li>Update and re-upload the corrected data (or complete the missing fields, as applicable in your workflow)</li>
                                    </ul>
                                    <br />
                                    If you need help interpreting the Error Report or the required fields, please contact your usual support channel or reply to this email.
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
            <div style="display:none;max-height:0;overflow:hidden;">Packaging Data Processing Complete – Review Required</div>
        </body>
    </html>
  `;
};
