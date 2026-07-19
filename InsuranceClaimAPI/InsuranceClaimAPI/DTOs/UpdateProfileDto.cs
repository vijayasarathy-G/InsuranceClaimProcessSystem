namespace InsuranceClaimAPI.DTOs
{
    public class UpdateProfileDto
    {
        public string FullName { get; set; }

        public string Phone { get; set; }

        public string Address { get; set; }

        public string? BankName { get; set; }
        public string? BankAccountNumber { get; set; }
        public string? BankIfsc { get; set; }

        public string? AvatarBase64 { get; set; }
    }
}