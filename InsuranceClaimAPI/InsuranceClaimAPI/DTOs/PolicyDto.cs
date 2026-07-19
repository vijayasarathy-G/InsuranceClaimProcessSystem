namespace InsuranceClaimAPI.DTOs
{
    public class PolicyDto
    {
        public string PolicyName { get; set; } = string.Empty;

        public string? PolicyType { get; set; }

        public decimal CoverageAmount { get; set; }

        public decimal Premium { get; set; }

        public string? Description { get; set; }
    }
}