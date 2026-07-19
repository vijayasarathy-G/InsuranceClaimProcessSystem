using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace InsuranceClaimAPI.Models
{
    public class Claim
    {
        [Key]
        public int ClaimId { get; set; }

        [Required]
        public int UserId { get; set; }

        [Required]
        public int PolicyId { get; set; }

        public decimal ClaimAmount { get; set; }

        public DateTime ClaimDate { get; set; }

        public string? Reason { get; set; }

        public string Status { get; set; } = "Pending";

        public string? Priority { get; set; }

        public string Verification { get; set; } = "Not Verified";

        public string? VerifiedBy { get; set; }

        public string? AdminRemarks { get; set; }

        public string? AiVerificationStatus { get; set; } = "Pending Started"; // Genuine, Suspicious, Fake, Unreadable
        public int? AiConfidenceScore { get; set; } = 0;
        public string? AiRemarks { get; set; }
        public string? AiRecommendedAction { get; set; } // Approve, Reject
        public string? AiTimelineStep { get; set; } = "Claim Submitted"; // Tracks timeline stages

        public DateTime SubmittedOn { get; set; } = DateTime.Now;

        [ForeignKey("UserId")]
        public User? User { get; set; }

        [ForeignKey("PolicyId")]
        public Policy? Policy { get; set; }

        public ICollection<ClaimDocument> ClaimDocuments { get; set; } = new List<ClaimDocument>();
    }
}