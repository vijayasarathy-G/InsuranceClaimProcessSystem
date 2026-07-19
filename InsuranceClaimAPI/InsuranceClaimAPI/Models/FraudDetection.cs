using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace InsuranceClaimAPI.Models
{
    public class FraudDetection
    {
        [Key]
        public int FraudId { get; set; }

        public int ClaimId { get; set; }

        public string? FraudStatus { get; set; }

        public int RiskScore { get; set; }

        public string? Remarks { get; set; }

        [ForeignKey("ClaimId")]
        public Claim? Claim { get; set; }
    }
}