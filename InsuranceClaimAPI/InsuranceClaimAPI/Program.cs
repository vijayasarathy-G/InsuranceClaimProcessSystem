using InsuranceClaimAPI.Data;
using InsuranceClaimAPI.Models;
using InsuranceClaimAPI.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using Microsoft.OpenApi.Models;

// Register PDFsharp Font Resolver
PdfSharp.Fonts.GlobalFontSettings.FontResolver = new InsuranceClaimAPI.Services.SimpleFontResolver();

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers().AddJsonOptions(options =>
{
    options.JsonSerializerOptions.ReferenceHandler = System.Text.Json.Serialization.ReferenceHandler.IgnoreCycles;
});

// Register IHttpClientFactory for controllers that call external APIs
builder.Services.AddHttpClient();

// MySQL Connection
builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseMySql(
        builder.Configuration.GetConnectionString("DefaultConnection"),
        ServerVersion.AutoDetect(builder.Configuration.GetConnectionString("DefaultConnection"))
    ));

// Swagger
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo { Title = "InsuranceClaimAPI", Version = "v1" });

    // Add JWT Bearer support in Swagger so authorized endpoints (like /api/users/profile) can be tested
    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Description = "JWT Authorization header using the Bearer scheme. Example: \"Bearer {token}\"",
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT"
    });

    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" }
            },
            new string[] { }
        }
    });
    // Add optional header parameters for chat API keys via operation filter
    c.OperationFilter<InsuranceClaimAPI.Swagger.AddChatApiKeyHeaderOperationFilter>();
});

// CORS
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowReact",
        policy =>
        {
            policy.SetIsOriginAllowed(origin => true)
                  .AllowAnyHeader()
                  .AllowAnyMethod()
                  .AllowCredentials();
        });
});

builder.Services.AddSignalR();

// JWT Authentication
var jwtSettings = builder.Configuration.GetSection("Jwt");
var key = Encoding.UTF8.GetBytes(jwtSettings["Key"]);

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.RequireHttpsMetadata = false;
    options.SaveToken = true;

    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,

        ValidIssuer = jwtSettings["Issuer"],
        ValidAudience = jwtSettings["Audience"],
        IssuerSigningKey = new SymmetricSecurityKey(key)
    };
});

builder.Services.AddAuthorization();
builder.Services.AddScoped<InsuranceClaimAPI.Services.PasswordService>();
builder.Services.AddScoped<InsuranceClaimAPI.Services.EmailService>();
builder.Services.AddScoped<InsuranceClaimAPI.Services.TotpService>();
builder.Services.AddScoped<InsuranceClaimAPI.Services.ReceiptPdfService>();
builder.Services.AddScoped<InsuranceClaimAPI.Services.AiVerificationService>();

builder.Services.AddScoped<InsuranceClaimAPI.Helpers.JwtHelper>();

var app = builder.Build();

// Swagger
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors("AllowReact");

app.UseStaticFiles();

if (!app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
}

app.UseAuthentication();

app.UseAuthorization();

app.MapControllers();
app.MapHub<InsuranceClaimAPI.Hubs.KycHub>("/kycHub");

// Seed Database
using (var scope = app.Services.CreateScope())
{
    var services = scope.ServiceProvider;
    try
    {
        var context = services.GetRequiredService<ApplicationDbContext>();
        var totpService = services.GetRequiredService<InsuranceClaimAPI.Services.TotpService>();

        // Execute CREATE TABLE for Kyc if not exists
        try
        {
            context.Database.ExecuteSqlRaw(@"
                CREATE TABLE IF NOT EXISTS Kyc (
                    KycId INT AUTO_INCREMENT PRIMARY KEY,
                    CustomerId INT NOT NULL,
                    AadhaarNumber VARCHAR(50) NOT NULL,
                    PANNumber VARCHAR(50) NOT NULL,
                    DocumentPath VARCHAR(255) NULL,
                    Status VARCHAR(20) NOT NULL DEFAULT 'Pending',
                    Remarks VARCHAR(255) NULL,
                    SubmittedDate DATETIME NOT NULL,
                    ApprovedBy VARCHAR(100) NULL,
                    ApprovedDate DATETIME NULL,
                    FOREIGN KEY (CustomerId) REFERENCES Users(UserId) ON DELETE CASCADE
                );
            ");
        }
        catch (Exception ex)
        {
            Console.WriteLine("Error creating Kyc table: " + ex.Message);
        }

        // Execute CREATE TABLE for AuditLogs if not exists
        try
        {
            context.Database.ExecuteSqlRaw(@"
                CREATE TABLE IF NOT EXISTS AuditLogs (
                    AuditId INT AUTO_INCREMENT PRIMARY KEY,
                    AdminId INT NOT NULL,
                    CustomerId INT NOT NULL,
                    ActionDate DATETIME NOT NULL,
                    Action VARCHAR(100) NOT NULL
                );
            ");
        }
        catch (Exception ex)
        {
            Console.WriteLine("Error creating AuditLogs table: " + ex.Message);
        }

        // Execute CREATE TABLE for Receipts if not exists
        try
        {
            context.Database.ExecuteSqlRaw(@"
                CREATE TABLE IF NOT EXISTS Receipts (
                    ReceiptId INT AUTO_INCREMENT PRIMARY KEY,
                    ReceiptNumber VARCHAR(100) NOT NULL UNIQUE,
                    ClaimId INT NOT NULL,
                    CustomerId INT NOT NULL,
                    PolicyId INT NOT NULL,
                    ClaimAmount DECIMAL(18, 2) NOT NULL,
                    ApprovedAmount DECIMAL(18, 2) NOT NULL,
                    ApprovalDate DATETIME NOT NULL,
                    PdfPath VARCHAR(255) NULL,
                    CreatedDate DATETIME NOT NULL,
                    FOREIGN KEY (ClaimId) REFERENCES Claims(ClaimId) ON DELETE CASCADE,
                    FOREIGN KEY (CustomerId) REFERENCES Users(UserId) ON DELETE CASCADE,
                    FOREIGN KEY (PolicyId) REFERENCES Policies(PolicyId) ON DELETE CASCADE
                );
            ");
        }
        catch (Exception ex)
        {
            Console.WriteLine("Error creating Receipts table: " + ex.Message);
        }
        
        // Execute raw schema migration to add 2FA fields if they do not exist
        try { context.Database.ExecuteSqlRaw("ALTER TABLE Users ADD COLUMN TwoFactorSecret VARCHAR(255) NULL;"); } catch { }
        try { context.Database.ExecuteSqlRaw("ALTER TABLE Users ADD COLUMN IsTwoFactorEnabled TINYINT(1) NOT NULL DEFAULT 0;"); } catch { }

        // Bank details & KYC columns
        try { context.Database.ExecuteSqlRaw("ALTER TABLE Users ADD COLUMN BankName VARCHAR(100) NULL;"); } catch { }
        try { context.Database.ExecuteSqlRaw("ALTER TABLE Users ADD COLUMN BankAccountNumber VARCHAR(100) NULL;"); } catch { }
        try { context.Database.ExecuteSqlRaw("ALTER TABLE Users ADD COLUMN BankIfsc VARCHAR(100) NULL;"); } catch { }
        try { context.Database.ExecuteSqlRaw("ALTER TABLE Users ADD COLUMN LoginCount INT NOT NULL DEFAULT 0;"); } catch { }
        try { context.Database.ExecuteSqlRaw("ALTER TABLE Users ADD COLUMN KycStatus VARCHAR(20) NOT NULL DEFAULT 'None';"); } catch { }
        try { context.Database.ExecuteSqlRaw("ALTER TABLE Users ADD COLUMN KycDocumentType VARCHAR(100) NULL;"); } catch { }
        try { context.Database.ExecuteSqlRaw("ALTER TABLE Users ADD COLUMN KycDocumentNumber VARCHAR(100) NULL;"); } catch { }
        try { context.Database.ExecuteSqlRaw("ALTER TABLE Users ADD COLUMN KycDocumentBase64 LONGTEXT NULL;"); } catch { }
        try { context.Database.ExecuteSqlRaw("ALTER TABLE Users ADD COLUMN IsActive TINYINT(1) NOT NULL DEFAULT 1;"); } catch { }
        try { context.Database.ExecuteSqlRaw("ALTER TABLE Users ADD COLUMN AvatarBase64 LONGTEXT NULL;"); } catch { }
        try { context.Database.ExecuteSqlRaw("ALTER TABLE Users ADD COLUMN FaceDescriptor LONGTEXT NULL;"); } catch { }
        
        // AI Verification columns on Claims table
        try { context.Database.ExecuteSqlRaw("ALTER TABLE Claims ADD COLUMN AiVerificationStatus VARCHAR(50) NULL;"); } catch { }
        try { context.Database.ExecuteSqlRaw("ALTER TABLE Claims ADD COLUMN AiConfidenceScore INT NULL;"); } catch { }
        try { context.Database.ExecuteSqlRaw("ALTER TABLE Claims ADD COLUMN AiRemarks TEXT NULL;"); } catch { }
        try { context.Database.ExecuteSqlRaw("ALTER TABLE Claims ADD COLUMN AiRecommendedAction VARCHAR(50) NULL;"); } catch { }
        try { context.Database.ExecuteSqlRaw("ALTER TABLE Claims ADD COLUMN AiTimelineStep VARCHAR(100) NULL;"); } catch { }
        
        // Expand document/file path columns to LONGTEXT to support large Base64 uploads
        try { context.Database.ExecuteSqlRaw("ALTER TABLE ClaimDocuments MODIFY COLUMN FilePath LONGTEXT NULL;"); } catch { }
        try { context.Database.ExecuteSqlRaw("ALTER TABLE Kyc MODIFY COLUMN DocumentPath LONGTEXT NULL;"); } catch { }
        
        // Ensure 2FA is active for admin and customer seed accounts
        try { context.Database.ExecuteSqlRaw("UPDATE Users SET IsTwoFactorEnabled = 1 WHERE Email IN ('vijayasarathyvijayasarathy36@gmail.com', 'vijayasarathy889@gmail.com', 'admin@insurance.com');"); } catch { }

        // Ensure all existing policies have a status of Active
        try { context.Database.ExecuteSqlRaw("UPDATE Policies SET Status = 'Active' WHERE Status IS NULL OR Status = '';"); } catch { }
        
        // Seed Users
        var passwordService = services.GetRequiredService<PasswordService>();
        
        // 1. Ensure Admin User exists under 'vijayasarathyvijayasarathy36@gmail.com'
        var adminUser = context.Users.FirstOrDefault(x => x.Email == "vijayasarathyvijayasarathy36@gmail.com");
        if (adminUser == null)
        {
            // Check if old admin exists and rename
            var oldAdmin = context.Users.FirstOrDefault(x => x.Email == "admin@insurance.com");
            if (oldAdmin != null)
            {
                oldAdmin.Email = "vijayasarathyvijayasarathy36@gmail.com";
                oldAdmin.PasswordHash = passwordService.HashPassword("Admin@123");
                oldAdmin.IsTwoFactorEnabled = true;
                oldAdmin.TwoFactorSecret = totpService.EncryptSecret("7SDFF5YVKGU3YLLA");
                context.SaveChanges();
            }
            else
            {
                // Create new admin
                context.Users.Add(new User
                {
                    FullName = "System Admin",
                    Email = "vijayasarathyvijayasarathy36@gmail.com",
                    PasswordHash = passwordService.HashPassword("Admin@123"),
                    Phone = "1234567890",
                    Address = "Admin HQ",
                    Role = "Admin",
                    IsTwoFactorEnabled = true,
                    TwoFactorSecret = totpService.EncryptSecret("7SDFF5YVKGU3YLLA"),
                    CreatedDate = DateTime.Now
                });
                context.SaveChanges();
            }
        }
        else
        {
            // Ensure admin user exists with correct password, role, and active status
            adminUser.PasswordHash = passwordService.HashPassword("Admin@123");
            adminUser.Role = "Admin";
            adminUser.IsActive = true;
            adminUser.IsTwoFactorEnabled = true;
            adminUser.TwoFactorSecret = totpService.EncryptSecret("7SDFF5YVKGU3YLLA");
            context.SaveChanges();
        }

        // 2. Ensure customer vijayasarathy889@gmail.com exists
        var customerUser = context.Users.FirstOrDefault(x => x.Email == "vijayasarathy889@gmail.com");
        if (customerUser == null)
        {
            context.Users.Add(new User
            {
                FullName = "Vijayasarathy",
                Email = "vijayasarathy889@gmail.com",
                PasswordHash = passwordService.HashPassword("vijay123"),
                Phone = "9999999999",
                Address = "Customer Home",
                Role = "Customer",
                IsTwoFactorEnabled = true,
                TwoFactorSecret = totpService.EncryptSecret("3SQH6SXVK3USYLLA"),
                CreatedDate = DateTime.Now
            });
            context.SaveChanges();
        }
        else
        {
            customerUser.IsTwoFactorEnabled = true;
            customerUser.TwoFactorSecret = totpService.EncryptSecret("3SQH6SXVK3USYLLA");
            context.SaveChanges();
        }

        // 3. Ensure customer John Doe exists
        var johnDoe = context.Users.FirstOrDefault(x => x.Email == "customer@insurance.com");
        if (johnDoe == null)
        {
            context.Users.Add(new User
            {
                FullName = "John Doe",
                Email = "customer@insurance.com",
                PasswordHash = passwordService.HashPassword("customer"),
                Phone = "0987654321",
                Address = "123 Main St",
                Role = "Customer",
                IsTwoFactorEnabled = false,
                CreatedDate = DateTime.Now
            });
            context.SaveChanges();
        }

        // Seed Policies
        var existingPolicyNames = context.Policies.Select(p => p.PolicyName).ToList();
        var seedPolicies = new List<Policy>
        {
            new Policy
            {
                PolicyName = "Health Shield Max",
                PolicyType = "Health",
                CoverageAmount = 500000m,
                Premium = 120m,
                Description = "Comprehensive family medical and health coverage.",
                Status = "Active"
            },
            new Policy
            {
                PolicyName = "Auto Guard Pro",
                PolicyType = "Auto",
                CoverageAmount = 100000m,
                Premium = 80m,
                Description = "Complete auto insurance covering collisions, comprehensive damages, and liability.",
                Status = "Active"
            },
            new Policy
            {
                PolicyName = "Home Secure Premier",
                PolicyType = "Property",
                CoverageAmount = 750000m,
                Premium = 150m,
                Description = "Premium home protection against fire, theft, natural disasters, and structural damage.",
                Status = "Active"
            },
            new Policy
            {
                PolicyName = "Life Protection Plan",
                PolicyType = "Life",
                CoverageAmount = 1000000m,
                Premium = 200m,
                Description = "Term life insurance offering security and peace of mind for your loved ones.",
                Status = "Active"
            },
            new Policy
            {
                PolicyName = "Travel Safe Voyager",
                PolicyType = "Travel",
                CoverageAmount = 150000m,
                Premium = 45m,
                Description = "Complete international travel coverage for luggage loss, trip delays, and medical emergencies.",
                Status = "Active"
            },
            new Policy
            {
                PolicyName = "Cyber Security Guard",
                PolicyType = "Cyber",
                CoverageAmount = 300000m,
                Premium = 95m,
                Description = "Protects businesses and individuals against data breaches, ransomware, and online identity theft.",
                Status = "Active"
            },
            new Policy
            {
                PolicyName = "Business Liability Shield",
                PolicyType = "Business",
                CoverageAmount = 1200000m,
                Premium = 250m,
                Description = "General business liability protection covering operations, products, and legal defense.",
                Status = "Active"
            }
        };

        foreach (var policy in seedPolicies)
        {
            if (!existingPolicyNames.Contains(policy.PolicyName))
            {
                context.Policies.Add(policy);
            }
        }
        
        context.SaveChanges();
    }
    catch (Exception ex)
    {
        var logger = services.GetRequiredService<ILogger<Program>>();
        logger.LogError(ex, "An error occurred seeding the DB.");
    }
}

app.Run();