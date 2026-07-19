using InsuranceClaimAPI.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace InsuranceClaimAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class DashboardController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public DashboardController(ApplicationDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<IActionResult> GetDashboard()
        {
            var totalCustomers = await _context.Users
                .CountAsync(x => x.Role == "Customer");

            var totalPolicies = await _context.Policies.CountAsync();

            var totalClaims = await _context.Claims.CountAsync();

            var pendingClaims = await _context.Claims
                .CountAsync(x => x.Status == "Pending");

            var approvedClaims = await _context.Claims
                .CountAsync(x => x.Status == "Approved");

            var rejectedClaims = await _context.Claims
                .CountAsync(x => x.Status == "Rejected");

            return Ok(new
            {
                totalCustomers,
                totalPolicies,
                totalClaims,
                pendingClaims,
                approvedClaims,
                rejectedClaims
            });
        }
    }
}