using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using System;
using System.IO;
using System.Linq;
using System.Threading.Tasks;
using InsuranceClaimAPI.Data;
using InsuranceClaimAPI.Models;
using InsuranceClaimAPI.Hubs;
using Microsoft.AspNetCore.Hosting;

namespace InsuranceClaimAPI.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class KycController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IHubContext<KycHub> _hubContext;
        private readonly IWebHostEnvironment _env;

        public KycController(ApplicationDbContext context, IHubContext<KycHub> hubContext, IWebHostEnvironment env)
        {
            _context = context;
            _hubContext = hubContext;
            _env = env;
        }

        public class KycSubmitDto
        {
            public int CustomerId { get; set; }
            public string AadhaarNumber { get; set; } = string.Empty;
            public string PANNumber { get; set; } = string.Empty;
            public string DocumentBase64 { get; set; } = string.Empty;
            public string DocumentFileName { get; set; } = string.Empty;
        }

        public class KycActionDto
        {
            public string ApprovedBy { get; set; } = string.Empty;
            public string Remarks { get; set; } = string.Empty;
        }

        // POST: api/Kyc/submit
        [HttpPost("submit")]
        public async Task<IActionResult> SubmitKyc([FromBody] KycSubmitDto dto)
        {
            var user = await _context.Users.FindAsync(dto.CustomerId);
            if (user == null) return NotFound(new { message = "Customer not found." });

            string? documentPath = null;
            if (!string.IsNullOrEmpty(dto.DocumentBase64))
            {
                try
                {
                    var uploadsFolder = Path.Combine(_env.WebRootPath, "uploads");
                    if (!Directory.Exists(uploadsFolder))
                    {
                        Directory.CreateDirectory(uploadsFolder);
                    }

                    var fileName = $"kyc_{dto.CustomerId}_{Guid.NewGuid().ToString().Substring(0, 8)}_{dto.DocumentFileName}";
                    var filePath = Path.Combine(uploadsFolder, fileName);

                    var base64Data = dto.DocumentBase64;
                    if (base64Data.Contains(","))
                    {
                        base64Data = base64Data.Split(',')[1];
                    }
                    var fileBytes = Convert.FromBase64String(base64Data);
                    await System.IO.File.WriteAllBytesAsync(filePath, fileBytes);

                    documentPath = $"/uploads/{fileName}";
                }
                catch (Exception ex)
                {
                    return BadRequest(new { message = "Failed to save uploaded document: " + ex.Message });
                }
            }

            var kyc = await _context.Kycs.FirstOrDefaultAsync(k => k.CustomerId == dto.CustomerId);
            if (kyc == null)
            {
                kyc = new Kyc
                {
                    CustomerId = dto.CustomerId,
                    AadhaarNumber = dto.AadhaarNumber,
                    PANNumber = dto.PANNumber,
                    DocumentPath = documentPath,
                    Status = "Pending",
                    SubmittedDate = DateTime.Now
                };
                _context.Kycs.Add(kyc);
            }
            else
            {
                kyc.AadhaarNumber = dto.AadhaarNumber;
                kyc.PANNumber = dto.PANNumber;
                if (documentPath != null)
                {
                    kyc.DocumentPath = documentPath;
                }
                kyc.Status = "Pending";
                kyc.Remarks = null;
                kyc.ApprovedBy = null;
                kyc.ApprovedDate = null;
                kyc.SubmittedDate = DateTime.Now;
            }

            user.KycStatus = "Pending";
            await _context.SaveChangesAsync();

            // Broadcast real-time update to admin connections
            await _hubContext.Clients.Group("Admins").SendAsync("KycSubmitted", new
            {
                customerId = user.UserId,
                customerName = user.FullName,
                email = user.Email,
                phone = user.Phone,
                aadhaarNumber = kyc.AadhaarNumber,
                panNumber = kyc.PANNumber,
                documentPath = kyc.DocumentPath,
                status = kyc.Status,
                submittedDate = kyc.SubmittedDate
            });

            // Broadcast status change back to customer dashboard
            await _hubContext.Clients.Group(user.Email.Trim().ToLower()).SendAsync("KycStatusUpdated", new
            {
                status = "Pending",
                remarks = ""
            });

            return Ok(new { message = "KYC submitted successfully.", status = "Pending" });
        }

        // GET: api/Kyc/status/{customerId}
        [HttpGet("status/{customerId}")]
        public async Task<IActionResult> GetKycStatus(int customerId)
        {
            var kyc = await _context.Kycs.FirstOrDefaultAsync(k => k.CustomerId == customerId);
            if (kyc == null)
            {
                return Ok(new { status = "None" });
            }

            return Ok(new
            {
                kycId = kyc.KycId,
                customerId = kyc.CustomerId,
                aadhaarNumber = kyc.AadhaarNumber,
                panNumber = kyc.PANNumber,
                documentPath = kyc.DocumentPath,
                status = kyc.Status,
                remarks = kyc.Remarks,
                submittedDate = kyc.SubmittedDate,
                approvedBy = kyc.ApprovedBy,
                approvedDate = kyc.ApprovedDate
            });
        }

        // GET: api/Kyc/pending
        [HttpGet("pending")]
        public async Task<IActionResult> GetPendingKyc()
        {
            var pendingList = await _context.Kycs
                .Include(k => k.Customer)
                .Where(k => k.Status == "Pending")
                .OrderByDescending(k => k.SubmittedDate)
                .Select(k => new
                {
                    kycId = k.KycId,
                    customerId = k.CustomerId,
                    customerName = k.Customer != null ? k.Customer.FullName : "Unknown",
                    email = k.Customer != null ? k.Customer.Email : "",
                    phone = k.Customer != null ? k.Customer.Phone : "",
                    aadhaarNumber = k.AadhaarNumber,
                    panNumber = k.PANNumber,
                    documentPath = k.DocumentPath,
                    status = k.Status,
                    submittedDate = k.SubmittedDate
                })
                .ToListAsync();

            return Ok(pendingList);
        }

        // POST: api/Kyc/approve/{kycId}
        [HttpPost("approve/{kycId}")]
        public async Task<IActionResult> ApproveKyc(int kycId, [FromBody] KycActionDto dto)
        {
            var kyc = await _context.Kycs
                .Include(k => k.Customer)
                .FirstOrDefaultAsync(k => k.KycId == kycId);

            if (kyc == null) return NotFound(new { message = "KYC record not found." });

            kyc.Status = "Approved";
            kyc.ApprovedBy = dto.ApprovedBy;
            kyc.ApprovedDate = DateTime.Now;
            kyc.Remarks = dto.Remarks;

            if (kyc.Customer != null)
            {
                kyc.Customer.KycStatus = "Approved";
            }

            await _context.SaveChangesAsync();

            // Broadcast update to client groups
            if (kyc.Customer != null)
            {
                await _hubContext.Clients.Group(kyc.Customer.Email.Trim().ToLower()).SendAsync("KycStatusUpdated", new
                {
                    status = "Approved",
                    remarks = dto.Remarks
                });
            }

            return Ok(new { message = "KYC Approved successfully." });
        }

        // POST: api/Kyc/reject/{kycId}
        [HttpPost("reject/{kycId}")]
        public async Task<IActionResult> RejectKyc(int kycId, [FromBody] KycActionDto dto)
        {
            var kyc = await _context.Kycs
                .Include(k => k.Customer)
                .FirstOrDefaultAsync(k => k.KycId == kycId);

            if (kyc == null) return NotFound(new { message = "KYC record not found." });

            kyc.Status = "Rejected";
            kyc.Remarks = dto.Remarks;
            kyc.ApprovedBy = dto.ApprovedBy;
            kyc.ApprovedDate = DateTime.Now;

            if (kyc.Customer != null)
            {
                kyc.Customer.KycStatus = "Rejected";
            }

            await _context.SaveChangesAsync();

            // Broadcast update to client groups
            if (kyc.Customer != null)
            {
                await _hubContext.Clients.Group(kyc.Customer.Email.Trim().ToLower()).SendAsync("KycStatusUpdated", new
                {
                    status = "Rejected",
                    remarks = dto.Remarks
                });
            }

            return Ok(new { message = "KYC Rejected successfully." });
        }

        [HttpGet("test-users")]
        public async Task<IActionResult> TestUsers()
        {
            var users = await _context.Users.ToListAsync();
            var kycs = await _context.Kycs.ToListAsync();
            return Ok(new { users, kycs });
        }
    }
}
