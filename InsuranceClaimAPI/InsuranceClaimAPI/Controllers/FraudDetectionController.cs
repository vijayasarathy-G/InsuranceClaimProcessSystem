using InsuranceClaimAPI.Data;
using InsuranceClaimAPI.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace InsuranceClaimAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class FraudDetectionController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public FraudDetectionController(ApplicationDbContext context)
        {
            _context = context;
        }

        // GET: api/FraudDetection
        [HttpGet]
        public async Task<IActionResult> GetFraudRecords()
        {
            var records = await _context.FraudDetections
                .Include(f => f.Claim)
                .ThenInclude(c => c.User)
                .Include(f => f.Claim)
                .ThenInclude(c => c.Policy)
                .Select(f => new
                {
                    fraudId = f.FraudId,
                    claimId = f.ClaimId,
                    riskScore = f.RiskScore,
                    fraudStatus = f.FraudStatus,
                    remarks = f.Remarks,
                    customerName = f.Claim != null && f.Claim.User != null ? f.Claim.User.FullName : "Unknown",
                    policyNumber = f.Claim != null && f.Claim.Policy != null ? $"POL-{f.Claim.Policy.PolicyId.ToString("D5")}" : "POL-00000",
                    claimAmount = f.Claim != null ? f.Claim.ClaimAmount : 0,
                    submittedOn = f.Claim != null ? f.Claim.SubmittedOn : DateTime.Now
                })
                .ToListAsync();

            return Ok(records);
        }

        public class FraudActionDto
        {
            public string FraudStatus { get; set; } = string.Empty;
            public string Remarks { get; set; } = string.Empty;
        }

        // POST: api/FraudDetection/action/{id}
        [HttpPost("action/{id}")]
        public async Task<IActionResult> UpdateFraudAction(int id, [FromBody] FraudActionDto dto)
        {
            var record = await _context.FraudDetections.FindAsync(id);
            if (record == null) return NotFound();

            record.FraudStatus = dto.FraudStatus;
            record.Remarks = dto.Remarks;

            await _context.SaveChangesAsync();
            return Ok(new { message = "Fraud status updated successfully." });
        }

        // GET: api/FraudDetection/5
        [HttpGet("{id}")]
        public async Task<IActionResult> GetFraudRecord(int id)
        {
            var record = await _context.FraudDetections.FindAsync(id);

            if (record == null)
                return NotFound();

            return Ok(record);
        }

        // POST: api/FraudDetection
        [HttpPost]
        public async Task<IActionResult> AddFraudRecord(FraudDetection fraud)
        {
            _context.FraudDetections.Add(fraud);
            await _context.SaveChangesAsync();

            return Ok(fraud);
        }

        // PUT: api/FraudDetection/5
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateFraudRecord(int id, FraudDetection fraud)
        {
            if (id != fraud.FraudId)
                return BadRequest();

            _context.Entry(fraud).State = EntityState.Modified;
            await _context.SaveChangesAsync();

            return Ok(fraud);
        }

        // DELETE: api/FraudDetection/5
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteFraudRecord(int id)
        {
            var record = await _context.FraudDetections.FindAsync(id);

            if (record == null)
                return NotFound();

            _context.FraudDetections.Remove(record);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Fraud record deleted successfully."
            });
        }
    }
}