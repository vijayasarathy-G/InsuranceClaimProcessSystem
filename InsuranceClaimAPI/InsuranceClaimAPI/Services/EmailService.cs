using System.Net;
using System.Net.Mail;

namespace InsuranceClaimAPI.Services
{
    public class EmailService
    {
        private readonly IConfiguration _configuration;
        private readonly ILogger<EmailService> _logger;

        public EmailService(IConfiguration configuration, ILogger<EmailService> logger)
        {
            _configuration = configuration;
            _logger = logger;
        }

        public async Task<bool> SendOtpEmailAsync(string toEmail, string otpCode)
        {
            var host = _configuration["Smtp:Host"];
            var portStr = _configuration["Smtp:Port"];
            var username = _configuration["Smtp:Username"];
            var password = _configuration["Smtp:Password"];
            var fromEmail = _configuration["Smtp:FromEmail"] ?? "noreply@insurance.com";

            if (string.IsNullOrEmpty(host) || string.IsNullOrEmpty(username) || string.IsNullOrEmpty(password))
            {
                _logger.LogWarning("SMTP Settings are not fully configured in appsettings.json. OTP email was skipped.");
                return false;
            }

            try
            {
                int port = int.TryParse(portStr, out var p) ? p : 587;
                bool enableSsl = bool.TryParse(_configuration["Smtp:EnableSsl"], out var ssl) ? ssl : true;

                using var client = new SmtpClient(host, port)
                {
                    Credentials = new NetworkCredential(username, password),
                    EnableSsl = enableSsl
                };

                var mailMessage = new MailMessage
                {
                    From = new MailAddress(fromEmail, "Smart Insurance System"),
                    Subject = "2-Step Verification Security Code",
                    Body = $@"
                        <div style='font-family: sans-serif; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px; max-width: 500px;'>
                            <h2 style='color: #1e3a8a; margin-top: 0;'>Insurance Claim Portal</h2>
                            <p style='color: #475569;'>Your 2-step verification login code is below:</p>
                            <div style='background: #f1f5f9; padding: 15px; border-radius: 8px; text-align: center; margin: 20px 0;'>
                                <span style='font-size: 28px; font-weight: bold; letter-spacing: 4px; color: #0f172a;'>{otpCode}</span>
                            </div>
                            <p style='color: #64748b; font-size: 13px;'>This code is valid for 5 minutes. If you did not request this code, please secure your account immediately.</p>
                        </div>",
                    IsBodyHtml = true
                };

                mailMessage.To.Add(toEmail);

                await client.SendMailAsync(mailMessage);
                _logger.LogInformation($"Successfully sent OTP email to {toEmail}");
                return true;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Failed to send OTP email to {toEmail}");
                return false;
            }
        }

        public async Task<bool> SendReceiptEmailAsync(string toEmail, string customerName, string receiptNumber, byte[] pdfAttachmentBytes, string pdfFileName)
        {
            var host = _configuration["Smtp:Host"];
            var portStr = _configuration["Smtp:Port"];
            var username = _configuration["Smtp:Username"];
            var password = _configuration["Smtp:Password"];
            var fromEmail = _configuration["Smtp:FromEmail"] ?? "noreply@insurance.com";

            if (string.IsNullOrEmpty(host) || string.IsNullOrEmpty(username) || string.IsNullOrEmpty(password))
            {
                _logger.LogWarning("SMTP Settings are not fully configured in appsettings.json. Receipt email was skipped.");
                return false;
            }

            try
            {
                int port = int.TryParse(portStr, out var p) ? p : 587;
                bool enableSsl = bool.TryParse(_configuration["Smtp:EnableSsl"], out var ssl) ? ssl : true;

                using var client = new SmtpClient(host, port)
                {
                    Credentials = new NetworkCredential(username, password),
                    EnableSsl = enableSsl
                };

                var mailMessage = new MailMessage
                {
                    From = new MailAddress(fromEmail, "Smart Insurance System"),
                    Subject = $"Insurance Claim Approved - Receipt {receiptNumber}",
                    Body = $@"
                        <div style='font-family: sans-serif; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px; max-width: 600px;'>
                            <h2 style='color: #1e3a8a; margin-top: 0;'>Insurance Claim Approved!</h2>
                            <p style='color: #475569;'>Dear {customerName},</p>
                            <p style='color: #475569;'>We are pleased to inform you that your insurance claim has been approved by the administrator. Your payment receipt is attached to this email and is also available in your Customer Portal.</p>
                            
                            <table style='width: 100%; border-collapse: collapse; margin: 20px 0;'>
                                <tr>
                                    <td style='padding: 8px 0; color: #64748b;'>Receipt Number:</td>
                                    <td style='padding: 8px 0; font-weight: bold; color: #0f172a;'>{receiptNumber}</td>
                                </tr>
                                <tr>
                                    <td style='padding: 8px 0; color: #64748b;'>Approval Date:</td>
                                    <td style='padding: 8px 0; font-weight: bold; color: #0f172a;'>{DateTime.Now:yyyy-MM-dd HH:mm:ss}</td>
                                </tr>
                            </table>
                            
                            <div style='background: #f0fdf4; padding: 15px; border-radius: 8px; border: 1px solid #dcfce7; color: #15803d; text-align: center; margin: 20px 0;'>
                                <strong>Your claim has been successfully settled. Please find the attached PDF receipt.</strong>
                            </div>
                            
                            <p style='color: #64748b; font-size: 13px;'>If you have any questions or require further assistance, please feel free to reach out to our claims helpdesk.</p>
                        </div>",
                    IsBodyHtml = true
                };

                mailMessage.To.Add(toEmail);

                // Add Attachment (MemoryStream should not be disposed before mail is sent)
                var pdfStream = new MemoryStream(pdfAttachmentBytes);
                var attachment = new Attachment(pdfStream, pdfFileName, "application/pdf");
                mailMessage.Attachments.Add(attachment);

                await client.SendMailAsync(mailMessage);
                _logger.LogInformation($"Successfully sent receipt email to {toEmail}");
                return true;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Failed to send receipt email to {toEmail}");
                return false;
            }
        }

        public async Task<bool> SendLoginNotificationEmailAsync(string toEmail, string userName)
        {
            var host = _configuration["Smtp:Host"];
            var portStr = _configuration["Smtp:Port"];
            var username = _configuration["Smtp:Username"];
            var password = _configuration["Smtp:Password"];
            var fromEmail = _configuration["Smtp:FromEmail"] ?? "noreply@insurance.com";

            if (string.IsNullOrEmpty(host) || string.IsNullOrEmpty(username) || string.IsNullOrEmpty(password))
            {
                _logger.LogWarning("SMTP Settings are not fully configured in appsettings.json. Login notification email was skipped.");
                return false;
            }

            try
            {
                int port = int.TryParse(portStr, out var p) ? p : 587;
                bool enableSsl = bool.TryParse(_configuration["Smtp:EnableSsl"], out var ssl) ? ssl : true;

                using var client = new SmtpClient(host, port)
                {
                    Credentials = new NetworkCredential(username, password),
                    EnableSsl = enableSsl
                };

                var mailMessage = new MailMessage
                {
                    From = new MailAddress(fromEmail, "Smart Insurance System"),
                    Subject = "Security Alert: New Login Detected",
                    Body = $@"
                        <div style='font-family: sans-serif; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px; max-width: 500px;'>
                            <h2 style='color: #1e3a8a; margin-top: 0;'>New Login Alert</h2>
                            <p style='color: #475569;'>Hello {userName},</p>
                            <p style='color: #475569;'>We detected a new login to your Smart Insurance System account at <strong>{DateTime.Now:yyyy-MM-dd HH:mm:ss}</strong>.</p>
                            <div style='background: #f8fafc; padding: 15px; border-radius: 8px; border: 1px solid #cbd5e1; margin: 20px 0;'>
                                <span style='font-size: 14px; color: #0f172a;'>If this was you, you can safely ignore this email. If this wasn't you, please secure your account immediately or contact support.</span>
                            </div>
                            <p style='color: #64748b; font-size: 13px;'>This email was sent automatically to secure your account.</p>
                        </div>",
                    IsBodyHtml = true
                };

                mailMessage.To.Add(toEmail);

                await client.SendMailAsync(mailMessage);
                _logger.LogInformation($"Successfully sent login notification email to {toEmail}");
                return true;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Failed to send login notification email to {toEmail}");
                return false;
            }
        }

        public async Task<bool> SendRegisterNotificationEmailAsync(string toEmail, string userName)
        {
            var host = _configuration["Smtp:Host"];
            var portStr = _configuration["Smtp:Port"];
            var username = _configuration["Smtp:Username"];
            var password = _configuration["Smtp:Password"];
            var fromEmail = _configuration["Smtp:FromEmail"] ?? "noreply@insurance.com";

            if (string.IsNullOrEmpty(host) || string.IsNullOrEmpty(username) || string.IsNullOrEmpty(password))
            {
                _logger.LogWarning("SMTP Settings are not fully configured in appsettings.json. Register notification email was skipped.");
                return false;
            }

            try
            {
                int port = int.TryParse(portStr, out var p) ? p : 587;
                bool enableSsl = bool.TryParse(_configuration["Smtp:EnableSsl"], out var ssl) ? ssl : true;

                using var client = new SmtpClient(host, port)
                {
                    Credentials = new NetworkCredential(username, password),
                    EnableSsl = enableSsl
                };

                var mailMessage = new MailMessage
                {
                    From = new MailAddress(fromEmail, "Smart Insurance System"),
                    Subject = "Welcome to Smart Insurance System!",
                    Body = $@"
                        <div style='font-family: sans-serif; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px; max-width: 500px;'>
                            <h2 style='color: #1e3a8a; margin-top: 0;'>Welcome Aboard!</h2>
                            <p style='color: #475569;'>Hello {userName},</p>
                            <p style='color: #475569;'>Your account has been successfully registered with email <strong>{toEmail}</strong> on our Smart Insurance System.</p>
                            <div style='background: #eff6ff; padding: 15px; border-radius: 8px; border: 1px solid #bfdbfe; color: #1e40af; text-align: center; margin: 20px 0;'>
                                <strong>You can now submit and track claims in real time!</strong>
                            </div>
                            <p style='color: #64748b; font-size: 13px;'>If you did not sign up for this account, please ignore this email or contact support.</p>
                        </div>",
                    IsBodyHtml = true
                };

                mailMessage.To.Add(toEmail);

                await client.SendMailAsync(mailMessage);
                _logger.LogInformation($"Successfully sent register notification email to {toEmail}");
                return true;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Failed to send register notification email to {toEmail}");
                return false;
            }
        }

        public async Task<bool> SendClaimRejectionEmailAsync(string toEmail, string customerName, int claimId, string remarks)
        {
            var host = _configuration["Smtp:Host"];
            var portStr = _configuration["Smtp:Port"];
            var username = _configuration["Smtp:Username"];
            var password = _configuration["Smtp:Password"];
            var fromEmail = _configuration["Smtp:FromEmail"] ?? "noreply@insurance.com";

            if (string.IsNullOrEmpty(host) || string.IsNullOrEmpty(username) || string.IsNullOrEmpty(password))
            {
                _logger.LogWarning("SMTP Settings are not fully configured in appsettings.json. Rejection email was skipped.");
                return false;
            }

            try
            {
                int port = int.TryParse(portStr, out var p) ? p : 587;
                bool enableSsl = bool.TryParse(_configuration["Smtp:EnableSsl"], out var ssl) ? ssl : true;

                using var client = new SmtpClient(host, port)
                {
                    Credentials = new NetworkCredential(username, password),
                    EnableSsl = enableSsl
                };

                var mailMessage = new MailMessage
                {
                    From = new MailAddress(fromEmail, "Smart Insurance System"),
                    Subject = $"Insurance Claim Rejected - Claim #CLM-{claimId}",
                    Body = $@"
                        <div style='font-family: sans-serif; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px; max-width: 600px;'>
                            <h2 style='color: #ef4444; margin-top: 0;'>Insurance Claim Rejection Notice</h2>
                            <p style='color: #475569;'>Dear {customerName},</p>
                            <p style='color: #475569;'>We regret to inform you that your insurance claim <strong>#CLM-{claimId}</strong> has been rejected by our claims review board.</p>
                            
                            <div style='background: #fef2f2; padding: 15px; border-radius: 8px; border: 1px solid #fee2e2; color: #b91c1c; margin: 20px 0;'>
                                <strong>Reason for Rejection:</strong> {remarks}
                            </div>
                            
                            <p style='color: #64748b; font-size: 13px;'>If you believe this decision was made in error or if you can provide additional supporting documents, please contact our helpdesk or resubmit a new claim with updated files.</p>
                        </div>",
                    IsBodyHtml = true
                };

                mailMessage.To.Add(toEmail);

                await client.SendMailAsync(mailMessage);
                _logger.LogInformation($"Successfully sent rejection email to {toEmail}");
                return true;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Failed to send rejection email to {toEmail}");
                return false;
            }
        }
    }
}
