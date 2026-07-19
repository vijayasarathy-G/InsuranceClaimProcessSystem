using InsuranceClaimAPI.Models;
using Microsoft.EntityFrameworkCore;

namespace InsuranceClaimAPI.Data
{
    public class ApplicationDbContext : DbContext
    {
        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
            : base(options)
        {
        }

        public DbSet<User> Users { get; set; }

        public DbSet<Policy> Policies { get; set; }

        public DbSet<Claim> Claims { get; set; }

        public DbSet<ClaimDocument> ClaimDocuments { get; set; }

        public DbSet<ClaimTimeline> ClaimTimelines { get; set; }

        public DbSet<FraudDetection> FraudDetections { get; set; }

        public DbSet<Notification> Notifications { get; set; }

        public DbSet<Kyc> Kycs { get; set; }

        public DbSet<AuditLog> AuditLogs { get; set; }

        public DbSet<Receipt> Receipts { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.Entity<User>().ToTable("Users");

            modelBuilder.Entity<Policy>().ToTable("Policies");

            modelBuilder.Entity<Claim>().ToTable("Claims");

            modelBuilder.Entity<ClaimDocument>().ToTable("ClaimDocuments");

            modelBuilder.Entity<ClaimTimeline>().ToTable("ClaimTimeline");

            modelBuilder.Entity<FraudDetection>().ToTable("FraudDetection");

            modelBuilder.Entity<Notification>().ToTable("Notifications");

            modelBuilder.Entity<Kyc>().ToTable("Kyc");

            modelBuilder.Entity<AuditLog>().ToTable("AuditLogs");

            modelBuilder.Entity<Receipt>().ToTable("Receipts");
        }
    }
}