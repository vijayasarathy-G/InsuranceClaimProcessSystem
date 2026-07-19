using System;
using System.IO;
using System.Net.Http;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Hosting;
using PdfSharp.Pdf;
using PdfSharp.Drawing;
using InsuranceClaimAPI.Models;

namespace InsuranceClaimAPI.Services
{
    public class ReceiptPdfService
    {
        private readonly IWebHostEnvironment _env;

        public ReceiptPdfService(IWebHostEnvironment env)
        {
            _env = env;
        }

        public async Task<(string relativePath, string fullPath)> GenerateReceiptPdfAsync(Receipt receipt, Claim claim)
        {
            // Set up folders
            var receiptsFolder = Path.Combine(_env.WebRootPath, "receipts");
            if (!Directory.Exists(receiptsFolder))
            {
                Directory.CreateDirectory(receiptsFolder);
            }

            var fileName = $"receipt_{claim.ClaimId}_{Guid.NewGuid().ToString().Substring(0, 8)}.pdf";
            var fullPath = Path.Combine(receiptsFolder, fileName);
            var relativePath = $"/receipts/{fileName}";

            // Create PDF Document
            var document = new PdfDocument();
            document.Info.Title = $"Insurance Claim Receipt - {receipt.ReceiptNumber}";
            document.Info.Author = "Smart Insurance System";

            var page = document.AddPage();
            page.Width = XUnit.FromInch(8.5);
            page.Height = XUnit.FromInch(11.0);

            using var gfx = XGraphics.FromPdfPage(page);

            // Fonts
            var titleFont = new XFont("Arial", 22, XFontStyleEx.Bold);
            var subtitleFont = new XFont("Arial", 12, XFontStyleEx.Bold);
            var headerFont = new XFont("Arial", 10, XFontStyleEx.Bold);
            var regularFont = new XFont("Arial", 10, XFontStyleEx.Regular);
            var italicFont = new XFont("Arial", 9, XFontStyleEx.Italic);
            var boldFont = new XFont("Arial", 10, XFontStyleEx.Bold);

            // Color Palette
            var primaryColor = XColor.FromArgb(30, 58, 138); // Dark Navy Blue
            var accentColor = XColor.FromArgb(16, 185, 129); // Green
            var greyColor = XColor.FromArgb(100, 116, 139); // Slate Grey
            var lightGreyBrush = new XSolidBrush(XColor.FromArgb(248, 250, 252));
            var borderPen = new XPen(XColor.FromArgb(226, 232, 240), 1);

            // 1. Draw Header / Logo Block
            // Draw a blue header bar on top
            gfx.DrawRectangle(new XSolidBrush(primaryColor), 0, 0, page.Width, 25);

            // Draw Logo Shield Icon
            gfx.DrawRectangle(new XSolidBrush(primaryColor), 40, 50, 40, 40);
            gfx.DrawString("SI", new XFont("Arial", 18, XFontStyleEx.Bold), XBrushes.White, new XRect(40, 50, 40, 40), XStringFormats.Center);

            // Company Title
            gfx.DrawString("SMART INSURANCE LTD", new XFont("Arial", 16, XFontStyleEx.Bold), new XSolidBrush(primaryColor), 95, 62);
            gfx.DrawString("Fast, Secure & Digital Claims Processing Desk", italicFont, new XSolidBrush(greyColor), 95, 78);

            // Contact Info Right-Aligned
            gfx.DrawString("Smart Insurance Headquarters", italicFont, new XSolidBrush(greyColor), new XRect(0, 50, page.Width - 40, 15), XStringFormats.TopRight);
            gfx.DrawString("Support: support@smartinsurance.com", italicFont, new XSolidBrush(greyColor), new XRect(0, 65, page.Width - 40, 15), XStringFormats.TopRight);
            gfx.DrawString("Phone: +1 (800) 555-0199", italicFont, new XSolidBrush(greyColor), new XRect(0, 80, page.Width - 40, 15), XStringFormats.TopRight);

            // Divider Line
            gfx.DrawLine(new XPen(greyColor, 1.5), 40, 105, page.Width - 40, 105);

            // 2. Receipt Banner & Status
            gfx.DrawString("CLAIM PAYMENT RECEIPT", titleFont, new XSolidBrush(primaryColor), 40, 135);
            
            // Draw a green "APPROVED" Badge
            var badgeRect = new XRect(page.Width - 160, 115, 120, 30);
            gfx.DrawRectangle(new XSolidBrush(accentColor), badgeRect);
            gfx.DrawString("APPROVED", new XFont("Arial", 12, XFontStyleEx.Bold), XBrushes.White, badgeRect, XStringFormats.Center);

            // 3. Receipt Details Block (Grid)
            var detailsBox = new XRect(40, 160, page.Width - 80, 100);
            gfx.DrawRectangle(lightGreyBrush, detailsBox);
            gfx.DrawRectangle(borderPen, detailsBox);

            // Left side details
            gfx.DrawString("Receipt Details:", subtitleFont, new XSolidBrush(primaryColor), 55, 175);
            gfx.DrawString($"Receipt Number:  {receipt.ReceiptNumber}", regularFont, XBrushes.Black, 55, 195);
            gfx.DrawString($"Claim Number:    CLM-{claim.ClaimId}", regularFont, XBrushes.Black, 55, 215);
            gfx.DrawString($"Policy Number:   POL-{claim.PolicyId}", regularFont, XBrushes.Black, 55, 235);

            // Right side details
            gfx.DrawString("Customer Info:", subtitleFont, new XSolidBrush(primaryColor), 350, 175);
            gfx.DrawString($"Customer Name:  {claim.User?.FullName ?? "N/A"}", regularFont, XBrushes.Black, 350, 195);
            gfx.DrawString($"Customer ID:    CUST-{claim.UserId}", regularFont, XBrushes.Black, 350, 215);
            gfx.DrawString($"Email Address:  {claim.User?.Email ?? "N/A"}", regularFont, XBrushes.Black, 350, 235);

            // 4. Claim / Financial Table Block
            var tableTop = 290;
            var tableWidth = page.Width - 80;
            
            // Table Header Background
            gfx.DrawRectangle(new XSolidBrush(primaryColor), 40, tableTop, tableWidth, 25);
            
            // Header Titles
            gfx.DrawString("Description", headerFont, XBrushes.White, 50, tableTop + 16);
            gfx.DrawString("Details / Reason", headerFont, XBrushes.White, 200, tableTop + 16);
            gfx.DrawString("Requested Amount", headerFont, XBrushes.White, 380, tableTop + 16);
            gfx.DrawString("Approved Amount", headerFont, XBrushes.White, 490, tableTop + 16);

            // Table Rows
            var rowTop = tableTop + 25;
            var rowHeight = 35;

            // Row Background
            gfx.DrawRectangle(lightGreyBrush, 40, rowTop, tableWidth, rowHeight);
            gfx.DrawLine(borderPen, 40, rowTop + rowHeight, page.Width - 40, rowTop + rowHeight);

            // Row values
            var policyName = claim.Policy?.PolicyName ?? $"Policy #{claim.PolicyId}";
            var policyType = claim.Policy?.PolicyType ?? "Standard";
            gfx.DrawString($"{policyName} ({policyType})", regularFont, XBrushes.Black, 50, rowTop + 20);
            gfx.DrawString(claim.Reason ?? "Medical/Auto Reimbursement", regularFont, XBrushes.Black, 200, rowTop + 20);
            gfx.DrawString($"INR {claim.ClaimAmount:N2}", regularFont, XBrushes.Black, 380, rowTop + 20);
            gfx.DrawString($"INR {receipt.ApprovedAmount:N2}", boldFont, new XSolidBrush(accentColor), 490, rowTop + 20);

            // Total Summary Box
            var summaryTop = rowTop + rowHeight + 20;
            var summaryRect = new XRect(page.Width - 250, summaryTop, 210, 80);
            gfx.DrawRectangle(lightGreyBrush, summaryRect);
            gfx.DrawRectangle(borderPen, summaryRect);

            gfx.DrawString("Claim Amount:", regularFont, XBrushes.Black, page.Width - 240, summaryTop + 20);
            gfx.DrawString($"INR {receipt.ClaimAmount:N2}", regularFont, XBrushes.Black, page.Width - 120, summaryTop + 20);

            gfx.DrawString("Disbursement Amount:", boldFont, XBrushes.Black, page.Width - 240, summaryTop + 45);
            gfx.DrawString($"INR {receipt.ApprovedAmount:N2}", boldFont, new XSolidBrush(accentColor), page.Width - 120, summaryTop + 45);

            gfx.DrawString($"Payment Status: PAID", italicFont, new XSolidBrush(greyColor), page.Width - 240, summaryTop + 70);

            // 5. Verification QR Code & Digital Signature Block
            var footerTop = summaryTop + 110;

            // QR Code (Fetch dynamically from qrserver.com based on receipt number)
            var qrRect = new XRect(40, footerTop, 110, 110);
            XImage? qrImage = null;
            try
            {
                var qrUrl = $"https://api.qrserver.com/v1/create-qr-code/?size=150x150&data={Uri.EscapeDataString(receipt.ReceiptNumber)}";
                using var httpClient = new HttpClient();
                httpClient.Timeout = TimeSpan.FromSeconds(4); // Short timeout
                var qrBytes = await httpClient.GetByteArrayAsync(qrUrl);
                using var qrStream = new MemoryStream(qrBytes);
                qrImage = XImage.FromStream(qrStream);
            }
            catch (Exception ex)
            {
                Console.WriteLine("Could not fetch QR code image: " + ex.Message);
            }

            if (qrImage != null)
            {
                gfx.DrawImage(qrImage, qrRect);
            }
            else
            {
                // Fallback to custom vector QR placeholder
                gfx.DrawRectangle(new XSolidBrush(XColor.FromArgb(240, 240, 240)), qrRect);
                gfx.DrawRectangle(borderPen, qrRect);
                gfx.DrawString("QR VERIFICATION", new XFont("Arial", 8, XFontStyleEx.Bold), XBrushes.Black, qrRect, XStringFormats.Center);
            }
            gfx.DrawString("Scan QR to verify", italicFont, new XSolidBrush(greyColor), 40, footerTop + 125);

            // Digital Signature Block
            var sigRect = new XRect(page.Width - 250, footerTop + 20, 210, 80);
            gfx.DrawRectangle(borderPen, sigRect);
            
            // Signature text/drawing
            gfx.DrawString("DIGITALLY SIGNED", new XFont("Courier New", 12, XFontStyleEx.Bold), XBrushes.Gray, page.Width - 240, footerTop + 40);
            gfx.DrawString("Smart Insurance Claims Dept.", regularFont, XBrushes.Black, page.Width - 240, footerTop + 55);
            gfx.DrawString($"On: {receipt.ApprovalDate:yyyy-MM-dd HH:mm:ss}", italicFont, new XSolidBrush(greyColor), page.Width - 240, footerTop + 75);

            // bottom disclaimer
            gfx.DrawLine(borderPen, 40, footerTop + 160, page.Width - 40, footerTop + 160);
            gfx.DrawString("This is an electronically generated insurance claim receipt. No physical signature is required.", italicFont, new XSolidBrush(greyColor), new XRect(40, footerTop + 165, page.Width - 80, 20), XStringFormats.TopCenter);

            // Save Document
            document.Save(fullPath);

            return (relativePath, fullPath);
        }
    }
}
