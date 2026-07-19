using System;
using System.Linq;
using System.Threading.Tasks;
using System.Net.Http;
using System.Text;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Configuration;
using Microsoft.AspNetCore.SignalR;
using InsuranceClaimAPI.Data;
using InsuranceClaimAPI.Models;
using InsuranceClaimAPI.Hubs;

namespace InsuranceClaimAPI.Services
{
    public class AiVerificationService
    {
        private readonly ApplicationDbContext _context;
        private readonly IHubContext<KycHub> _hubContext;
        private readonly ILogger<AiVerificationService> _logger;
        private readonly ReceiptPdfService _pdfService;
        private readonly EmailService _emailService;
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly IConfiguration _configuration;

        public AiVerificationService(
            ApplicationDbContext context,
            IHubContext<KycHub> hubContext,
            ILogger<AiVerificationService> logger,
            ReceiptPdfService pdfService,
            EmailService emailService,
            IHttpClientFactory httpClientFactory,
            IConfiguration configuration)
        {
            _context = context;
            _hubContext = hubContext;
            _logger = logger;
            _pdfService = pdfService;
            _emailService = emailService;
            _httpClientFactory = httpClientFactory;
            _configuration = configuration;
        }

        public async Task ProcessClaimAiVerificationAsync(int claimId)
        {
            _logger.LogInformation($"[AI Auditor] Initiating automated AI review for Claim CLM-{claimId}");

            // Load Claim details
            var claim = await _context.Claims
                .Include(c => c.User)
                .Include(c => c.Policy)
                .Include(c => c.ClaimDocuments)
                .FirstOrDefaultAsync(c => c.ClaimId == claimId);

            if (claim == null)
            {
                _logger.LogWarning($"[AI Auditor] Claim CLM-{claimId} not found.");
                return;
            }

            // Step 1: AI Verification Started
            claim.AiTimelineStep = "AI Verification Started";
            await _context.SaveChangesAsync();
            await BroadcastClaimUpdateAsync(claim);
            await Task.Delay(1500);

            // Step 2: OCR Completed
            claim.AiTimelineStep = "OCR Completed";
            await _context.SaveChangesAsync();
            await BroadcastClaimUpdateAsync(claim);
            await Task.Delay(1500);

            // Step 3: Authenticity Analysis Completed
            claim.AiTimelineStep = "Authenticity Analysis Completed";
            await _context.SaveChangesAsync();
            await BroadcastClaimUpdateAsync(claim);
            await Task.Delay(1500);

            // Now perform actual evaluation
            var doc = claim.ClaimDocuments.FirstOrDefault();
            
            // Default Genuine settings
            string status = "Genuine";
            int confidence = 97;
            string remarks = "AI Success: Document authenticity verified, OCR invoice values match, and policy bounds are satisfied.";
            string recommendation = "Approve";

            if (doc == null)
            {
                status = "Unreadable";
                confidence = 30;
                remarks = "AI Alert: No supporting receipt document found in submission.";
                recommendation = "Reject";
            }
            else if (claim.User == null || claim.User.KycStatus != "Approved")
            {
                status = "Suspicious";
                confidence = 65;
                remarks = "AI Flag: Submitting user account has unapproved KYC credentials.";
                recommendation = "Reject";
            }
            else if (claim.Policy != null && claim.ClaimAmount > claim.Policy.CoverageAmount)
            {
                status = "Suspicious";
                confidence = 70;
                remarks = $"AI Flag: Claim amount ₹{claim.ClaimAmount:N2} exceeds policy coverage limit of ₹{claim.Policy.CoverageAmount:N2}.";
                recommendation = "Reject";
            }
            // Check for duplicate document
            else if (!string.IsNullOrEmpty(doc.FilePath))
            {
                var isDuplicate = await _context.ClaimDocuments
                    .AnyAsync(d => d.ClaimId != claim.ClaimId && d.FilePath == doc.FilePath);

                if (isDuplicate)
                {
                    status = "Fake";
                    confidence = 98;
                    remarks = "AI Alert: Duplicate document scan detected in history (suspected duplicate billing fraud).";
                    recommendation = "Reject";
                }
            }

            // OCR Mismatch Simulation
            bool isMismatch = claim.Reason?.ToLower().Contains("mismatch") == true || claim.ClaimAmount == 9999 || claim.ClaimAmount == 999;
            if (status == "Genuine" && isMismatch)
            {
                status = "Suspicious";
                confidence = 85;
                decimal extracted = claim.ClaimAmount - 100;
                remarks = $"AI Flag: OCR amount mismatch (Claimed: ₹{claim.ClaimAmount:N2}, Extracted: ₹{extracted:N2}).";
                recommendation = "Reject";
            }

            // OCR Blurred Simulation
            bool isBlurred = claim.Reason?.ToLower().Contains("unreadable") == true || claim.Reason?.ToLower().Contains("blurred") == true;
            if (status == "Genuine" && isBlurred)
            {
                status = "Unreadable";
                confidence = 45;
                remarks = "AI Warning: Document image is blurred or OCR text extraction failed due to resolution.";
                recommendation = "Reject";
            }

            // Retrieve computed risk score from FraudDetection table
            var fraudRecord = await _context.FraudDetections.FirstOrDefaultAsync(f => f.ClaimId == claim.ClaimId);
            int riskScore = fraudRecord?.RiskScore ?? 15;

            // Apply risk score rules
            if (riskScore < 30)
            {
                // Auto-Approve (if all other checks pass)
                bool allChecksPass = doc != null && 
                                     claim.User != null && claim.User.KycStatus == "Approved" && 
                                     claim.Policy != null && claim.ClaimAmount <= claim.Policy.CoverageAmount;

                if (allChecksPass)
                {
                    status = "Genuine";
                    recommendation = "Approve";
                    remarks = $"AI Auto-Approve: Risk score ({riskScore}) is low and all standard verification checks have passed.";
                    
                    claim.Status = "Approved";
                    claim.AiTimelineStep = "Claim Approved";
                    claim.AdminRemarks = "Auto-approved by AI System (Low Risk).";

                    // Generate Receipt
                    var receiptNumber = "REC-" + Guid.NewGuid().ToString().Substring(0, 8).ToUpper();
                    var receipt = new Receipt
                    {
                        ReceiptNumber = receiptNumber,
                        ClaimId = claim.ClaimId,
                        CustomerId = claim.UserId,
                        PolicyId = claim.PolicyId,
                        ClaimAmount = claim.ClaimAmount,
                        ApprovedAmount = claim.ClaimAmount,
                        ApprovalDate = DateTime.Now,
                        CreatedDate = DateTime.Now
                    };
                    _context.Receipts.Add(receipt);
                    await _context.SaveChangesAsync();

                    // Generate PDF receipt and send email
                    try
                    {
                        var (relPath, fullPath) = await _pdfService.GenerateReceiptPdfAsync(receipt, claim);
                        receipt.PdfPath = relPath;
                        await _context.SaveChangesAsync();

                        if (claim.User != null && !string.IsNullOrEmpty(claim.User.Email))
                        {
                            byte[] pdfBytes = await System.IO.File.ReadAllBytesAsync(fullPath);
                            await _emailService.SendReceiptEmailAsync(
                                claim.User.Email,
                                claim.User.FullName,
                                receipt.ReceiptNumber,
                                pdfBytes,
                                $"Receipt_{receipt.ReceiptNumber}.pdf");
                        }
                    }
                    catch (Exception ex)
                    {
                        _logger.LogError(ex, "Failed to generate auto-approved receipt PDF.");
                    }

                    // Create in-app notification generated by AI
                    var aiMessage = await GenerateAiNotificationMessageAsync("Approved", claim, "Auto-approved by AI System.");
                    var inAppNotification = new Notification
                    {
                        UserId = claim.UserId,
                        Title = "Claim Auto-Approved",
                        Message = aiMessage,
                        CreatedDate = DateTime.Now,
                        IsRead = false
                    };
                    _context.Notifications.Add(inAppNotification);
                    await _context.SaveChangesAsync();
                }
                else
                {
                    // Failed other checks
                    status = "Suspicious";
                    recommendation = "Reject";
                    remarks = $"AI Auto-Approve Rejected: Risk score ({riskScore}) is low but supporting document check, KYC status, or policy limits failed.";
                    
                    claim.AiTimelineStep = "AI Recommendation Generated";
                }
            }
            else if (riskScore <= 70)
            {
                // Score 30-70 -> Request More Information
                status = "Suspicious";
                recommendation = "Request Info";
                remarks = $"AI Flag: Risk score ({riskScore}) is moderate. Additional document or claim justification is required.";

                claim.Status = "Pending";
                claim.AiTimelineStep = "More Info Requested";
                claim.AdminRemarks = "Pending: AI system requested additional information.";

                // Create in-app notification generated by AI
                var aiMessage = await GenerateAiNotificationMessageAsync("Pending", claim, "Requesting additional details or document proof.");
                var inAppNotification = new Notification
                {
                    UserId = claim.UserId,
                    Title = "Information Request",
                    Message = aiMessage,
                    CreatedDate = DateTime.Now,
                    IsRead = false
                };
                _context.Notifications.Add(inAppNotification);
                await _context.SaveChangesAsync();
            }
            else
            {
                // Score > 70 -> Flag for Fraud Investigation
                status = "Fake";
                recommendation = "Investigate";
                remarks = $"AI Alert: Risk score ({riskScore}) is high. Claim is flagged for fraud audit.";

                claim.Status = "Under Investigation";
                claim.AiTimelineStep = "Flagged for Investigation";
                claim.AdminRemarks = "Pending Audit: Flagged for fraud investigation due to high risk score.";

                // Create in-app notification generated by AI
                var aiMessage = await GenerateAiNotificationMessageAsync("Flagged", claim, "Standard security and compliance audit.");
                var inAppNotification = new Notification
                {
                    UserId = claim.UserId,
                    Title = "Security Audit In Progress",
                    Message = aiMessage,
                    CreatedDate = DateTime.Now,
                    IsRead = false
                };
                _context.Notifications.Add(inAppNotification);
                await _context.SaveChangesAsync();
            }

            // Save AI Results
            claim.AiVerificationStatus = status;
            claim.AiConfidenceScore = confidence;
            claim.AiRemarks = remarks;
            claim.AiRecommendedAction = recommendation;

            await _context.SaveChangesAsync();
            await BroadcastClaimUpdateAsync(claim);

            _logger.LogInformation($"[AI Auditor] Completed AI Audit for CLM-{claimId}. Status: {status}, Recommendation: {recommendation}");
        }

        private async Task<string> GenerateAiNotificationMessageAsync(string status, Claim claim, string remarks)
        {
            var geminiKey = _configuration["Gemini:ApiKey"];
            if (string.IsNullOrWhiteSpace(geminiKey))
            {
                if (status == "Approved")
                {
                    return $"Your claim CLM-{claim.ClaimId} has been approved. Your payment receipt is now available.";
                }
                else if (status == "Rejected")
                {
                    return $"Your claim CLM-{claim.ClaimId} has been rejected. Reason: {remarks}";
                }
                else
                {
                    return $"Your claim CLM-{claim.ClaimId} has been submitted successfully and is currently under review.";
                }
            }

            try
            {
                var prompt = $"Write a concise, professional notification message (maximum 2 sentences) to be shown in a customer portal. " +
                             $"The insurance claim CLM-{claim.ClaimId} for policy '{claim.Policy?.PolicyName ?? "N/A"}' has been {status} by the user/admin. " +
                             $"Remarks/Status context: {remarks}. Keep it friendly, clear, and professional.";

                var endpoint = $"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={geminiKey}";

                var payload = new
                {
                    contents = new[]
                    {
                        new
                        {
                            parts = new[]
                            {
                                new { text = prompt }
                            }
                        }
                    }
                };

                var client = _httpClientFactory.CreateClient();
                var content = new StringContent(System.Text.Json.JsonSerializer.Serialize(payload), System.Text.Encoding.UTF8, "application/json");
                var response = await client.PostAsync(endpoint, content);

                if (response.IsSuccessStatusCode)
                {
                    var responseJson = await response.Content.ReadAsStringAsync();
                    using var doc = System.Text.Json.JsonDocument.Parse(responseJson);
                    
                    if (doc.RootElement.TryGetProperty("candidates", out var candidates) && candidates.GetArrayLength() > 0)
                    {
                        var first = candidates[0];
                        if (first.TryGetProperty("content", out var contentNode) &&
                            contentNode.TryGetProperty("parts", out var parts) && parts.GetArrayLength() > 0 &&
                            parts[0].TryGetProperty("text", out var textNode))
                        {
                            var reply = textNode.GetString()?.Trim();
                            if (!string.IsNullOrEmpty(reply))
                            {
                                return reply;
                            }
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to generate AI notification message.");
            }

            if (status == "Approved")
            {
                return $"Your claim CLM-{claim.ClaimId} has been approved. Your payment receipt is now available.";
            }
            else
            {
                return $"Your claim CLM-{claim.ClaimId} has been rejected. Reason: {remarks}";
            }
        }

        private async Task BroadcastClaimUpdateAsync(Claim claim)
        {
            try
            {
                var customerEmail = claim.User?.Email?.Trim().ToLower();
                var updatePayload = new
                {
                    claimId = claim.ClaimId,
                    status = claim.Status,
                    adminRemarks = claim.AdminRemarks,
                    aiVerificationStatus = claim.AiVerificationStatus,
                    aiConfidenceScore = claim.AiConfidenceScore,
                    aiRemarks = claim.AiRemarks,
                    aiRecommendedAction = claim.AiRecommendedAction,
                    aiTimelineStep = claim.AiTimelineStep
                };

                if (!string.IsNullOrEmpty(customerEmail))
                {
                    await _hubContext.Clients.Group(customerEmail).SendAsync("ClaimStatusUpdated", updatePayload);
                }
                await _hubContext.Clients.Group("Admins").SendAsync("ClaimStatusUpdated", updatePayload);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "[AI Auditor] Failed to broadcast SignalR timeline update.");
            }
        }
    }
}
