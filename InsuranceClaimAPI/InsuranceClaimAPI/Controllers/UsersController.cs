using InsuranceClaimAPI.Data;
using InsuranceClaimAPI.DTOs;
using InsuranceClaimAPI.Models;
using InsuranceClaimAPI.Hubs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace InsuranceClaimAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class UsersController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IHubContext<KycHub> _kycHubContext;

        public UsersController(ApplicationDbContext context, IHubContext<KycHub> kycHubContext)
        {
            _context = context;
            _kycHubContext = kycHubContext;
        }

        // GET ALL USERS
        [HttpGet]
        public async Task<IActionResult> GetUsers()
        {
            var users = await _context.Users.ToListAsync();
            return Ok(users);
        }

        // GET CUSTOMER ONLY
        [HttpGet("customers")]
        public async Task<IActionResult> GetCustomers()
        {
            var customers = await _context.Users
                .Where(x => x.Role == "Customer" && x.IsActive)
                .ToListAsync();

            return Ok(customers);
        }

        // GET USER BY ID
        [HttpGet("{id}")]
        public async Task<IActionResult> GetUser(int id)
        {
            var user = await _context.Users.FindAsync(id);

            if (user == null)
                return NotFound();

            return Ok(user);
        }

        // DELETE USER
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteUser(int id)
        {
            var user = await _context.Users.FindAsync(id);

            if (user == null)
                return NotFound();

            _context.Users.Remove(user);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "User Deleted Successfully"
            });
        }
        // GET LOGGED-IN USER PROFILE
        [Authorize]
        [HttpGet("profile")]
        public async Task<IActionResult> GetProfile()
        {
            var email = User.FindFirst(ClaimTypes.Email)?.Value;

            if (email == null)
                return Unauthorized();

            var user = await _context.Users
                .FirstOrDefaultAsync(x => x.Email == email);

            if (user == null)
                return NotFound();

            return Ok(user);
        }
        // UPDATE PROFILE
        [Authorize]
        [HttpPut("profile")]
        public async Task<IActionResult> UpdateProfile(UpdateProfileDto dto)
        {
            var email = User.FindFirst(ClaimTypes.Email)?.Value;

            if (email == null)
                return Unauthorized();

            var user = await _context.Users
                .FirstOrDefaultAsync(x => x.Email == email);

            if (user == null)
                return NotFound();

            user.FullName = dto.FullName;
            user.Phone = dto.Phone;
            user.Address = dto.Address;
            
            // Map bank details
            user.BankName = dto.BankName;
            user.BankAccountNumber = dto.BankAccountNumber;
            user.BankIfsc = dto.BankIfsc;

            // Map profile avatar
            user.AvatarBase64 = dto.AvatarBase64;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Profile Updated Successfully",
                user // Return updated user details
            });
        }

        // SUBMIT CUSTOMER KYC
        [Authorize]
        [HttpPost("submit-kyc")]
        public async Task<IActionResult> SubmitKyc(SubmitKycDto dto)
        {
            var email = User.FindFirst(ClaimTypes.Email)?.Value;
            if (email == null) return Unauthorized();

            var user = await _context.Users.FirstOrDefaultAsync(x => x.Email == email);
            if (user == null) return NotFound(new { message = "User not found." });

            user.KycStatus = "Pending";
            user.KycDocumentType = dto.DocumentType;
            user.KycDocumentNumber = dto.DocumentNumber;
            user.KycDocumentBase64 = dto.DocumentBase64;

            await _context.SaveChangesAsync();

            return Ok(new { message = "KYC documents submitted successfully. Verification pending admin review.", kycStatus = user.KycStatus });
        }

        // GET PENDING KYC REQUESTS
        [HttpGet("pending-kyc")]
        public async Task<IActionResult> GetPendingKyc()
        {
            var pendingKycs = await _context.Kycs
                .Include(k => k.Customer)
                .Where(k => k.Status == "Pending")
                .OrderByDescending(k => k.SubmittedDate)
                .ToListAsync();

            var result = new List<object>();

            foreach (var k in pendingKycs)
            {
                string base64Content = string.Empty;
                if (!string.IsNullOrEmpty(k.DocumentPath))
                {
                    try
                    {
                        // Map uploads folder path
                        var uploadsFolder = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "uploads");
                        var fileName = Path.GetFileName(k.DocumentPath);
                        var filePath = Path.Combine(uploadsFolder, fileName);
                        
                        if (System.IO.File.Exists(filePath))
                        {
                            var bytes = await System.IO.File.ReadAllBytesAsync(filePath);
                            var ext = Path.GetExtension(filePath).ToLower();
                            var mimeType = ext == ".pdf" ? "application/pdf" : "image/jpeg";
                            base64Content = $"data:{mimeType};base64,{Convert.ToBase64String(bytes)}";
                        }
                    }
                    catch (Exception ex)
                    {
                        Console.WriteLine("Error reading KYC scan file for dashboard: " + ex.Message);
                    }
                }

                result.Add(new
                {
                    userId = k.CustomerId,
                    fullName = k.Customer != null ? k.Customer.FullName : "Unknown",
                    email = k.Customer != null ? k.Customer.Email : "",
                    kycStatus = k.Status,
                    kycDocumentType = "Aadhaar & PAN",
                    kycDocumentNumber = $"AADHAAR: {k.AadhaarNumber} | PAN: {k.PANNumber}",
                    kycDocumentBase64 = base64Content
                });
            }

            return Ok(result);
        }

        // VERIFY KYC (APPROVE / REJECT)
        [HttpPost("verify-kyc/{id}")]
        public async Task<IActionResult> VerifyKyc(int id, [FromBody] VerifyKycDto dto)
        {
            var user = await _context.Users.FindAsync(id);
            if (user == null) return NotFound(new { message = "User not found." });

            if (dto.Status != "Approved" && dto.Status != "Rejected")
            {
                return BadRequest(new { message = "Invalid verification status. Must be 'Approved' or 'Rejected'." });
            }

            user.KycStatus = dto.Status;

            // Sync with associated Kycs table entry
            var kyc = await _context.Kycs.FirstOrDefaultAsync(k => k.CustomerId == id);
            if (kyc != null)
            {
                kyc.Status = dto.Status;
                kyc.ApprovedBy = "System Admin";
                kyc.ApprovedDate = DateTime.Now;
                kyc.Remarks = dto.Status == "Approved" ? "Approved via admin console" : "Rejected via admin console";
            }

            await _context.SaveChangesAsync();

            // Broadcast real-time status change back to customer dashboard
            await _kycHubContext.Clients.Group(user.Email.Trim().ToLower()).SendAsync("KycStatusUpdated", new
            {
                status = dto.Status,
                remarks = dto.Status == "Approved" ? "Approved by Admin" : "Rejected by Admin"
            });

            return Ok(new { message = $"KYC status updated to '{dto.Status}' successfully.", userId = user.UserId, kycStatus = user.KycStatus });
        }

        // TOGGLE CUSTOMER ACTIVE STATUS
        [HttpPut("toggle-status/{id}")]
        public async Task<IActionResult> ToggleStatus(int id)
        {
            var user = await _context.Users.FindAsync(id);
            if (user == null) return NotFound(new { message = "User not found." });

            user.IsActive = !user.IsActive;
            await _context.SaveChangesAsync();

            return Ok(new { message = $"User active status toggled to '{user.IsActive}' successfully.", userId = user.UserId, isActive = user.IsActive });
        }

        // DEACTIVATE/DELETE CUSTOMER (SOFT DELETE)
        [Authorize(Roles = "Admin")]
        [HttpDelete("deactivate/{id}")]
        public async Task<IActionResult> DeactivateCustomer(int id)
        {
            var user = await _context.Users.FindAsync(id);
            if (user == null) return NotFound(new { message = "User not found." });

            if (user.Role == "Admin")
            {
                return BadRequest(new { message = "Administrators cannot be deleted/deactivated." });
            }

            user.IsActive = false;

            // Log in Audit History
            var adminIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            int adminId = 0;
            if (!string.IsNullOrEmpty(adminIdClaim))
            {
                int.TryParse(adminIdClaim, out adminId);
            }

            var auditRecord = new AuditLog
            {
                AdminId = adminId,
                CustomerId = user.UserId,
                ActionDate = DateTime.UtcNow,
                Action = "Delete/Deactivate"
            };

            _context.AuditLogs.Add(auditRecord);
            await _context.SaveChangesAsync();

            // Broadcast real-time deactivation event via SignalR
            await _kycHubContext.Clients.All.SendAsync("UserDeactivated", user.UserId);

            return Ok(new { message = "Customer has been deactivated successfully.", userId = user.UserId });
        }
    }
}