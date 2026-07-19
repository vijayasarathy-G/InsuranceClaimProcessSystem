using System.ComponentModel.DataAnnotations;

namespace InsuranceClaimAPI.Models
{
    public class Policy
    {
        [Key]
        public int PolicyId { get; set; }

        [Required]
        [StringLength(100)]
        public string PolicyName { get; set; }

        [StringLength(50)]
        public string? PolicyType { get; set; }

        public decimal CoverageAmount { get; set; }

        public decimal Premium { get; set; }

        public string? Description { get; set; }

        public string Status { get; set; } = "Active";
    }
}