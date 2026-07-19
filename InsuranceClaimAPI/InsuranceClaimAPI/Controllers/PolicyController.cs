using InsuranceClaimAPI.Data;
using InsuranceClaimAPI.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace InsuranceClaimAPI.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class PolicyController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public PolicyController(ApplicationDbContext context)
        {
            _context = context;
        }

        // GET: api/Policy
        [HttpGet]
        public async Task<IActionResult> GetPolicies()
        {
            var policies = await _context.Policies.ToListAsync();
            return Ok(policies);
        }

        // GET: api/Policy/5
        [HttpGet("{id}")]
        public async Task<IActionResult> GetPolicy(int id)
        {
            var policy = await _context.Policies.FindAsync(id);

            if (policy == null)
                return NotFound(new { message = "Policy not found" });

            return Ok(policy);
        }

        // POST: api/Policy
        [Authorize(Roles = "Admin")]
        [HttpPost]
        public async Task<IActionResult> AddPolicy(Policy policy)
        {
            _context.Policies.Add(policy);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Policy added successfully"
            });
        }

        // PUT: api/Policy/5
        [Authorize(Roles = "Admin")]
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdatePolicy(int id, Policy policy)
        {
            if (id != policy.PolicyId)
                return BadRequest();

            _context.Entry(policy).State = EntityState.Modified;
            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Policy updated successfully"
            });
        }

        // DELETE: api/Policy/5
        [Authorize(Roles = "Admin")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeletePolicy(int id)
        {
            var policy = await _context.Policies.FindAsync(id);

            if (policy == null)
                return NotFound(new { message = "Policy not found" });

            _context.Policies.Remove(policy);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Policy deleted successfully"
            });
        }
    }
}