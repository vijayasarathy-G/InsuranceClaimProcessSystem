using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace InsuranceClaimAPI.Models
{
    public class Receipt
    {
        [Key]
        public int ReceiptId { get; set; }

        [Required]
        [StringLength(100)]
        public string ReceiptNumber { get; set; } = string.Empty;

        [Required]
        public int ClaimId { get; set; }

        [Required]
        public int CustomerId { get; set; }

        [Required]
        public int PolicyId { get; set; }

        public decimal ClaimAmount { get; set; }

        public decimal ApprovedAmount { get; set; }

        public DateTime ApprovalDate { get; set; }

        [StringLength(255)]
        public string? PdfPath { get; set; }

        public DateTime CreatedDate { get; set; } = DateTime.Now;

        [ForeignKey("ClaimId")]
        public Claim? Claim { get; set; }

        [ForeignKey("CustomerId")]
        public User? Customer { get; set; }

        [ForeignKey("PolicyId")]
        public Policy? Policy { get; set; }
    }
}
