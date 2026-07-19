using InsuranceClaimAPI.Data;
using InsuranceClaimAPI.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace InsuranceClaimAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ClaimTimelineController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public ClaimTimelineController(ApplicationDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            return Ok(await _context.ClaimTimelines.ToListAsync());
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> Get(int id)
        {
            var timeline = await _context.ClaimTimelines.FindAsync(id);

            if (timeline == null)
                return NotFound();

            return Ok(timeline);
        }

        [HttpPost]
        public async Task<IActionResult> Create(ClaimTimeline timeline)
        {
            _context.ClaimTimelines.Add(timeline);
            await _context.SaveChangesAsync();

            return Ok(timeline);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> Update(int id, ClaimTimeline timeline)
        {
            if (id != timeline.TimelineId)
                return BadRequest();

            _context.Entry(timeline).State = EntityState.Modified;
            await _context.SaveChangesAsync();

            return Ok(timeline);
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            var timeline = await _context.ClaimTimelines.FindAsync(id);

            if (timeline == null)
                return NotFound();

            _context.ClaimTimelines.Remove(timeline);
            await _context.SaveChangesAsync();

            return Ok("Claim Timeline Deleted Successfully");
        }
    }
}