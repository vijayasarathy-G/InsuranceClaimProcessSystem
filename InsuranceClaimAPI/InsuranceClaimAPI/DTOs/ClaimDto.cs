namespace InsuranceClaimAPI.DTOs
{
    public class ClaimDto
    {
        public int UserId { get; set; }

        public int PolicyId { get; set; }

        public decimal ClaimAmount { get; set; }

        public DateTime ClaimDate { get; set; }

        public string? Reason { get; set; }
    }
}