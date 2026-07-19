using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace InsuranceClaimAPI.Models
{
    public class ClaimTimeline
    {
        [Key]
        public int TimelineId { get; set; }

        public int ClaimId { get; set; }

        public string? Stage { get; set; }

        public DateTime StageDate { get; set; } = DateTime.Now;

        [ForeignKey("ClaimId")]
        [System.Text.Json.Serialization.JsonIgnore]
        public Claim? Claim { get; set; }
    }
}