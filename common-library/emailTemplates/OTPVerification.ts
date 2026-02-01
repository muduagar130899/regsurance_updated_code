export const OTPVerificationTemplate = (otp: string): string => {
    return `
        <!DOCTYPE html>
        <html lang="en">
            <head>
                <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
                <meta name="viewport" content="width=device-width, initial-scale=1.0" />
                <title>RegSurance Verification Code</title>
                <style>
                    /* Clients ignore embedded CSS mostly; use inline styles where possible */
                </style>
            </head>
            <body style="margin:0;padding:0;background-color:#f6f8fb;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f6f8fb;">
                    <tr>
                        <td align="center" style="padding:24px;">
                            <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:12px;box-shadow:0 2px 8px rgba(16,24,40,0.06);">
                                <tr>
                                    <td style="padding:24px 24px 0 24px;text-align:left;color:#111827;font-family:Inter,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
                                    <div style="font-size:14px;color:#6b7280;">RegSurance</div>
                                    <h1 style="margin:8px 0 0 0;font-size:20px;line-height:28px;font-weight:600;">Your verification code</h1>
                                    </td>
                                </tr>
                                <tr>
                                    <td style="padding:16px 24px 0 24px;color:#374151;font-family:Inter,Segoe UI,Roboto,Helvetica,Arial,sans-serif;font-size:14px;line-height:22px;">
                                    Use the code below to complete your sign in. For your security, this code will expire in 10 minutes.
                                    </td>
                                </tr>
                                <tr>
                                    <td style="padding:24px 24px 0 24px;text-align:center;">
                                    <div style="display:inline-block;padding:12px 20px;border-radius:10px;border:1px solid #e5e7eb;font-family:SFMono-Regular,Consolas,Menlo,monospace;font-weight:700;font-size:28px;letter-spacing:4px;color:#111827;background:#f9fafb;">
                                        ${otp}
                                    </div>
                                    </td>
                                </tr>
                                <tr>
                                    <td style="padding:24px 24px 0 24px;color:#6b7280;font-family:Inter,Segoe UI,Roboto,Helvetica,Arial,sans-serif;font-size:12px;line-height:20px;">
                                    If you did not request this code, you can safely ignore this email.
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
                <div style="display:none;max-height:0;overflow:hidden;">Your RegSurance verification code</div>
            </body>
        </html>
    `;
};
