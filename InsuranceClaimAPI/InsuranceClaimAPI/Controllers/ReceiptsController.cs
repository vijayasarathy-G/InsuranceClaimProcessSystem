using System;
using System.IO;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using InsuranceClaimAPI.Data;
using InsuranceClaimAPI.Models;
using InsuranceClaimAPI.Services;

namespace InsuranceClaimAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ReceiptsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly ReceiptPdfService _pdfService;
        private readonly EmailService _emailService;
        private readonly ILogger<ReceiptsController> _logger;

        public ReceiptsController(
            ApplicationDbContext context,
            ReceiptPdfService pdfService,
            EmailService emailService,
            ILogger<ReceiptsController> logger)
        {
            _context = context;
            _pdfService = pdfService;
            _emailService = emailService;
            _logger = logger;
        }

        // ===============================
        // GET ALL RECEIPTS (Admin only)
        // ===============================
        [HttpGet]
        public async Task<IActionResult> GetReceipts()
        {
            var receipts = await _context.Receipts
                .Include(r => r.Customer)
                .Include(r => r.Policy)
                .Include(r => r.Claim)
                .OrderByDescending(r => r.ApprovalDate)
                .Select(r => new
                {
                    receiptId = r.ReceiptId,
                    receiptNumber = r.ReceiptNumber,
                    claimId = r.ClaimId,
                    customerId = r.CustomerId,
                    customerName = r.Customer != null ? r.Customer.FullName : "Unknown",
                    policyId = r.PolicyId,
                    policyName = r.Policy != null ? r.Policy.PolicyName : "Unknown",
                    claimAmount = r.ClaimAmount,
                    approvedAmount = r.ApprovedAmount,
                    approvalDate = r.ApprovalDate,
                    pdfPath = r.PdfPath,
                    createdDate = r.CreatedDate
                })
                .ToListAsync();

            return Ok(receipts);
        }

        // ===============================
        // GET RECEIPTS FOR A CUSTOMER
        // ===============================
        [HttpGet("customer/{customerId}")]
        public async Task<IActionResult> GetCustomerReceipts(int customerId)
        {
            var receipts = await _context.Receipts
                .Include(r => r.Customer)
                .Include(r => r.Policy)
                .Include(r => r.Claim)
                .Where(r => r.CustomerId == customerId)
                .OrderByDescending(r => r.ApprovalDate)
                .Select(r => new
                {
                    receiptId = r.ReceiptId,
                    receiptNumber = r.ReceiptNumber,
                    claimId = r.ClaimId,
                    customerId = r.CustomerId,
                    customerName = r.Customer != null ? r.Customer.FullName : "Unknown",
                    policyId = r.PolicyId,
                    policyName = r.Policy != null ? r.Policy.PolicyName : "Unknown",
                    claimAmount = r.ClaimAmount,
                    approvedAmount = r.ApprovedAmount,
                    approvalDate = r.ApprovalDate,
                    pdfPath = r.PdfPath,
                    createdDate = r.CreatedDate
                })
                .ToListAsync();

            return Ok(receipts);
        }

        // ===============================
        // GET RECEIPT BY CLAIM ID
        // ===============================
        [HttpGet("claim/{claimId}")]
        public async Task<IActionResult> GetReceiptByClaim(int claimId)
        {
            var r = await _context.Receipts
                .Include(r => r.Customer)
                .Include(r => r.Policy)
                .FirstOrDefaultAsync(r => r.ClaimId == claimId);

            if (r == null)
                return NotFound(new { message = "Receipt not found for this claim." });

            return Ok(new
            {
                receiptId = r.ReceiptId,
                receiptNumber = r.ReceiptNumber,
                claimId = r.ClaimId,
                customerId = r.CustomerId,
                customerName = r.Customer != null ? r.Customer.FullName : "Unknown",
                policyId = r.PolicyId,
                policyName = r.Policy != null ? r.Policy.PolicyName : "Unknown",
                claimAmount = r.ClaimAmount,
                approvedAmount = r.ApprovedAmount,
                approvalDate = r.ApprovalDate,
                pdfPath = r.PdfPath,
                createdDate = r.CreatedDate
            });
        }

        // ===============================
        // GET RECEIPT BY ID
        // ===============================
        [HttpGet("{id}")]
        public async Task<IActionResult> GetReceipt(int id)
        {
            var r = await _context.Receipts
                .Include(r => r.Customer)
                .Include(r => r.Policy)
                .FirstOrDefaultAsync(r => r.ReceiptId == id);

            if (r == null)
                return NotFound();

            return Ok(new
            {
                receiptId = r.ReceiptId,
                receiptNumber = r.ReceiptNumber,
                claimId = r.ClaimId,
                customerId = r.CustomerId,
                customerName = r.Customer != null ? r.Customer.FullName : "Unknown",
                policyId = r.PolicyId,
                policyName = r.Policy != null ? r.Policy.PolicyName : "Unknown",
                claimAmount = r.ClaimAmount,
                approvedAmount = r.ApprovedAmount,
                approvalDate = r.ApprovalDate,
                pdfPath = r.PdfPath,
                createdDate = r.CreatedDate
            });
        }

        // ===============================
        // REGENERATE RECEIPT PDF (Admin option)
        // ===============================
        [HttpPost("regenerate/{claimId}")]
        public async Task<IActionResult> RegenerateReceipt(int claimId)
        {
            var claim = await _context.Claims
                .Include(c => c.User)
                .Include(c => c.Policy)
                .FirstOrDefaultAsync(c => c.ClaimId == claimId);

            if (claim == null)
                return NotFound(new { message = "Claim not found." });

            if (claim.Status != "Approved")
                return BadRequest(new { message = "Only approved claims can have receipts generated." });

            var receipt = await _context.Receipts.FirstOrDefaultAsync(r => r.ClaimId == claimId);
            if (receipt == null)
            {
                // Create a new receipt if it didn't exist for some reason
                receipt = new Receipt
                {
                    ReceiptNumber = $"REC-{DateTime.Now:yyyyMMdd}-{claim.ClaimId}",
                    ClaimId = claim.ClaimId,
                    CustomerId = claim.UserId,
                    PolicyId = claim.PolicyId,
                    ClaimAmount = claim.ClaimAmount,
                    ApprovedAmount = claim.ClaimAmount, // Default to full amount
                    ApprovalDate = DateTime.Now,
                    CreatedDate = DateTime.Now
                };
                _context.Receipts.Add(receipt);
                await _context.SaveChangesAsync();
            }

            // Regenerate PDF
            try
            {
                var (relativePath, fullPath) = await _pdfService.GenerateReceiptPdfAsync(receipt, claim);
                receipt.PdfPath = relativePath;
                await _context.SaveChangesAsync();

                // Send email notification with PDF attachment
                if (claim.User != null && !string.IsNullOrEmpty(claim.User.Email))
                {
                    try
                    {
                        byte[] pdfBytes = await System.IO.File.ReadAllBytesAsync(fullPath);
                        await _emailService.SendReceiptEmailAsync(
                            claim.User.Email,
                            claim.User.FullName,
                            receipt.ReceiptNumber,
                            pdfBytes,
                            $"Receipt_{receipt.ReceiptNumber}.pdf");
                    }
                    catch (Exception mailEx)
                    {
                        _logger.LogError(mailEx, "Failed to send receipt email to user during regeneration.");
                    }
                }

                return Ok(new { message = "Receipt PDF regenerated and emailed successfully.", pdfPath = relativePath });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Failed to generate receipt PDF: " + ex.Message });
            }
        }
    }
}
