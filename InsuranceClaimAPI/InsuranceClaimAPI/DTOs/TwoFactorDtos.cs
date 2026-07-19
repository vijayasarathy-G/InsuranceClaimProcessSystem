namespace InsuranceClaimAPI.DTOs
{
    public class Setup2FaDto
    {
        public string Email { get; set; }
    }

    public class Enable2FaDto
    {
        public string Email { get; set; }
        public string Secret { get; set; }
        public string Code { get; set; }
    }

    public class Disable2FaDto
    {
        public string Email { get; set; }
    }

    public class SubmitKycDto
    {
        public string Email { get; set; }
        public string DocumentType { get; set; }
        public string DocumentNumber { get; set; }
        public string DocumentBase64 { get; set; }
    }

    public class VerifyKycDto
    {
        public string Status { get; set; }
    }

    public class FaceVerifyDto
    {
        public string Email { get; set; } = string.Empty;
        public float[] LiveDescriptor { get; set; } = System.Array.Empty<float>();
    }
}
