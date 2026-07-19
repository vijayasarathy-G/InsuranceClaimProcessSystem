using System;
using System.ComponentModel.DataAnnotations;

namespace InsuranceClaimAPI.Models
{
    public class AuditLog
    {
        [Key]
        public int AuditId { get; set; }

        public int AdminId { get; set; }

        public int CustomerId { get; set; }

        public DateTime ActionDate { get; set; } = DateTime.UtcNow;

        public string Action { get; set; } = string.Empty;
    }
}
