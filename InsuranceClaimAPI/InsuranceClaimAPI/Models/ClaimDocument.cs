using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace InsuranceClaimAPI.Models
{
    public class ClaimDocument
    {
        [Key]
        public int DocumentId { get; set; }

        public int ClaimId { get; set; }

        public string? FileName { get; set; }

        public string? FilePath { get; set; }

        public string? DocumentType { get; set; }

        public DateTime UploadTime { get; set; } = DateTime.Now;

        public string DocumentStatus { get; set; } = "Uploaded";

        [ForeignKey("ClaimId")]
        [System.Text.Json.Serialization.JsonIgnore]
        public Claim? Claim { get; set; }
    }
}