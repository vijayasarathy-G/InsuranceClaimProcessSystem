using System.ComponentModel.DataAnnotations;

namespace InsuranceClaimAPI.DTOs
{
    public class Verify2FaDto
    {
        [Required]
        public string Email { get; set; } = string.Empty;

        [Required]
        public string Code { get; set; } = string.Empty;
    }
}
