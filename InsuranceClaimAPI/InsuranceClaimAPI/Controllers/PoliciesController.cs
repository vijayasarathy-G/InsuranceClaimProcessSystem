using InsuranceClaimAPI.Data;
using InsuranceClaimAPI.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace InsuranceClaimAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class PoliciesController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public PoliciesController(ApplicationDbContext context)
        {
            _context = context;
        }

        // GET: api/Policies
        [HttpGet]
        public async Task<IActionResult> GetPolicies()
        {
            var policies = await _context.Policies.ToListAsync();
            return Ok(policies);
        }

        // GET: api/Policies/5
        [HttpGet("{id}")]
        public async Task<IActionResult> GetPolicy(int id)
        {
            var policy = await _context.Policies.FindAsync(id);

            if (policy == null)
                return NotFound();

            return Ok(policy);
        }

        // POST: api/Policies
        [HttpPost]
        public async Task<IActionResult> AddPolicy(Policy policy)
        {
            _context.Policies.Add(policy);
            await _context.SaveChangesAsync();

            return Ok(policy);
        }

        // PUT: api/Policies/5
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdatePolicy(int id, Policy policy)
        {
            if (id != policy.PolicyId)
                return BadRequest();

            _context.Entry(policy).State = EntityState.Modified;
            await _context.SaveChangesAsync();

            return Ok(policy);
        }

        // DELETE: api/Policies/5
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeletePolicy(int id)
        {
            var policy = await _context.Policies.FindAsync(id);

            if (policy == null)
                return NotFound();

            try
            {
                _context.Policies.Remove(policy);
                await _context.SaveChangesAsync();
                return Ok(new { message = "Policy Deleted Successfully" });
            }
            catch (DbUpdateException)
            {
                // Soft-delete if linked to claims
                _context.Entry(policy).State = EntityState.Detached;
                
                var policyToUpdate = await _context.Policies.FindAsync(id);
                if (policyToUpdate != null)
                {
                    policyToUpdate.Status = "Inactive";
                    await _context.SaveChangesAsync();
                    return Ok(new { message = "Policy deactivated successfully" });
                }
                throw;
            }
        }
    }
}