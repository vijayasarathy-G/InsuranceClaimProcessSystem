using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace InsuranceClaimAPI.Models
{
    public class Kyc
    {
        [Key]
        public int KycId { get; set; }

        [Required]
        public int CustomerId { get; set; }

        [Required]
        [StringLength(50)]
        public string AadhaarNumber { get; set; } = string.Empty;

        [Required]
        [StringLength(50)]
        public string PANNumber { get; set; } = string.Empty;

        public string? DocumentPath { get; set; }

        [Required]
        [StringLength(20)]
        public string Status { get; set; } = "Pending"; // Pending, Approved, Rejected

        public string? Remarks { get; set; }

        public DateTime SubmittedDate { get; set; } = DateTime.Now;

        public string? ApprovedBy { get; set; }

        public DateTime? ApprovedDate { get; set; }

        [ForeignKey("CustomerId")]
        public User? Customer { get; set; }
    }
}
