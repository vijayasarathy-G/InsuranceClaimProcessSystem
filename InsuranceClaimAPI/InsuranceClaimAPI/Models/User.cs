using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace InsuranceClaimAPI.Models
{
    public class User
    {
        [Key]
        public int UserId { get; set; }

        [Required]
        [StringLength(100)]
        public string FullName { get; set; }

        [Required]
        [StringLength(100)]
        public string Email { get; set; }

        [Required]
        public string PasswordHash { get; set; }

        [StringLength(15)]
        public string? Phone { get; set; }

        [StringLength(255)]
        public string? Address { get; set; }

        public string Role { get; set; } = "Customer";

        [System.Text.Json.Serialization.JsonIgnore]
        public string? TwoFactorSecret { get; set; }

        public bool IsTwoFactorEnabled { get; set; } = false;

        public string? BankName { get; set; }
        public string? BankAccountNumber { get; set; }
        public string? BankIfsc { get; set; }

        public int LoginCount { get; set; } = 0;

        public string KycStatus { get; set; } = "None"; // None, Pending, Approved, Rejected
        public string? KycDocumentType { get; set; }
        public string? KycDocumentNumber { get; set; }
        public string? KycDocumentBase64 { get; set; }

        public bool IsActive { get; set; } = true;
        public string? AvatarBase64 { get; set; }
        public string? FaceDescriptor { get; set; }

        public DateTime CreatedDate { get; set; } = DateTime.Now;
    }
}