using InsuranceClaimAPI.Data;
using InsuranceClaimAPI.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace InsuranceClaimAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ClaimDocumentsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IServiceScopeFactory _scopeFactory;

        public ClaimDocumentsController(ApplicationDbContext context, IServiceScopeFactory scopeFactory)
        {
            _context = context;
            _scopeFactory = scopeFactory;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            return Ok(await _context.ClaimDocuments.ToListAsync());
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> Get(int id)
        {
            var doc = await _context.ClaimDocuments.FindAsync(id);

            if (doc == null)
                return NotFound();

            return Ok(doc);
        }

        [HttpPost]
        public async Task<IActionResult> Create(ClaimDocument document)
        {
            _context.ClaimDocuments.Add(document);
            await _context.SaveChangesAsync();

            // Run AI Auditing process in the background using a safe new service scope (fire and forget)
            var claimId = document.ClaimId;
            _ = Task.Run(async () =>
            {
                using (var scope = _scopeFactory.CreateScope())
                {
                    var aiService = scope.ServiceProvider.GetRequiredService<Services.AiVerificationService>();
                    try
                    {
                        await aiService.ProcessClaimAiVerificationAsync(claimId);
                    }
                    catch (Exception ex)
                    {
                        Console.WriteLine($"[AI Auditor Exception] Error processing Claim CLM-{claimId}: {ex}");
                    }
                }
            });

            return Ok(document);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> Update(int id, ClaimDocument document)
        {
            if (id != document.DocumentId)
                return BadRequest();

            _context.Entry(document).State = EntityState.Modified;
            await _context.SaveChangesAsync();

            return Ok(document);
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            var doc = await _context.ClaimDocuments.FindAsync(id);

            if (doc == null)
                return NotFound();

            _context.ClaimDocuments.Remove(doc);
            await _context.SaveChangesAsync();

            return Ok("Claim Document Deleted Successfully");
        }
    }
}