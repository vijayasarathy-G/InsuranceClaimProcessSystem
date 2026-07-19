using InsuranceClaimAPI.Models;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

namespace InsuranceClaimAPI.Helpers
{
    public class JwtHelper
    {
        private readonly IConfiguration _configuration;

        public JwtHelper(IConfiguration configuration)
        {
            _configuration = configuration;
        }

        public string GenerateToken(User user)
        {
            var claims = new[]
 {
    new System.Security.Claims.Claim(
        ClaimTypes.NameIdentifier,
        user.UserId.ToString()
    ),

    new System.Security.Claims.Claim(
        ClaimTypes.Name,
        user.FullName
    ),

    new System.Security.Claims.Claim(
        ClaimTypes.Email,
        user.Email
    ),

    new System.Security.Claims.Claim(
        ClaimTypes.Role,
        user.Role
    )
};

            var key = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(_configuration["Jwt:Key"]!)
            );

            var credentials =
                new SigningCredentials(
                    key,
                    SecurityAlgorithms.HmacSha256
                );

            var token =
                new JwtSecurityToken(
                    issuer: _configuration["Jwt:Issuer"],
                    audience: _configuration["Jwt:Audience"],
                    claims: claims,
                    expires: DateTime.Now.AddMinutes(
                        Convert.ToDouble(
                            _configuration["Jwt:DurationInMinutes"]
                        )
                    ),
                    signingCredentials: credentials
                );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }
    }
}