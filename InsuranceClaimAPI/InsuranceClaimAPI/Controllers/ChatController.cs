using Microsoft.AspNetCore.Mvc;
using System.Text.Json;
using System.Text;
using System.Linq;
using System.Net.Http.Headers;
using System.Collections.Generic;
using Microsoft.EntityFrameworkCore;
using InsuranceClaimAPI.Data;
using InsuranceClaimAPI.Models;

namespace InsuranceClaimAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ChatController : ControllerBase
    {
        private readonly IConfiguration _configuration;
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly ApplicationDbContext _context;

        public ChatController(IConfiguration configuration, IHttpClientFactory httpClientFactory, ApplicationDbContext context)
        {
            _configuration = configuration;
            _httpClientFactory = httpClientFactory;
            _context = context;
        }

        [HttpPost]
        public async Task<IActionResult> Chat([FromBody] ChatRequest request, [FromHeader(Name = "X-Gemini-Key")] string? xGeminiKey, [FromHeader(Name = "X-HF-Key")] string? xHfKey)
        {
            if (request == null || string.IsNullOrWhiteSpace(request.Message))
            {
                return BadRequest(new { response = "Message content cannot be empty." });
            }
            // Prefer HF key if provided
            var hfKey = !string.IsNullOrWhiteSpace(xHfKey) ? xHfKey : _configuration["HuggingFace:ApiKey"];
            var geminiKey = !string.IsNullOrWhiteSpace(xGeminiKey) ? xGeminiKey : _configuration["Gemini:ApiKey"];

            // If HF key available, call Hugging Face Inference API
            if (!string.IsNullOrWhiteSpace(hfKey))
            {
                try
                {
                    var model = _configuration["HuggingFace:Model"] ?? "gpt2";
                    var endpoint = $"https://api-inference.huggingface.co/models/{model}";

                    var payload = new Dictionary<string, object>
                    {
                        ["inputs"] = request.Message,
                        ["parameters"] = new Dictionary<string, object> { ["max_new_tokens"] = 256 }
                    };

                    var client = _httpClientFactory.CreateClient();
                    client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", hfKey);

                    var content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");
                    var response = await client.PostAsync(endpoint, content);

                    var responseJson = await response.Content.ReadAsStringAsync();

                    if (!response.IsSuccessStatusCode)
                    {
                        // Try to extract message from HF error
                        string err = responseJson;
                        try
                        {
                            using var errDoc = JsonDocument.Parse(responseJson);
                            if (errDoc.RootElement.ValueKind == JsonValueKind.Object && errDoc.RootElement.TryGetProperty("error", out var e))
                                err = e.GetString() ?? responseJson;
                        }
                        catch { }
                        return Ok(new { response = $"HuggingFace Error: {err}" });
                    }

                    try
                    {
                        using var doc = JsonDocument.Parse(responseJson);
                        string reply = string.Empty;

                        if (doc.RootElement.ValueKind == JsonValueKind.Array && doc.RootElement.GetArrayLength() > 0)
                        {
                            var first = doc.RootElement[0];
                            if (first.ValueKind == JsonValueKind.Object && first.TryGetProperty("generated_text", out var gt))
                            {
                                reply = gt.GetString() ?? string.Empty;
                            }
                            else if (first.ValueKind == JsonValueKind.Object && first.TryGetProperty("summary_text", out var st))
                            {
                                reply = st.GetString() ?? string.Empty;
                            }
                        }
                        else if (doc.RootElement.ValueKind == JsonValueKind.Object && doc.RootElement.TryGetProperty("generated_text", out var gt2))
                        {
                            reply = gt2.GetString() ?? string.Empty;
                        }

                        if (string.IsNullOrEmpty(reply))
                            reply = responseJson; // fallback to raw response

                        return Ok(new { response = reply });
                    }
                    catch (JsonException)
                    {
                        return Ok(new { response = responseJson });
                    }
                }
                catch (Exception ex)
                {
                    return StatusCode(500, new { error = "Internal server error", message = ex.Message });
                }
            }

            // Otherwise, fall back to Gemini if available
            if (string.IsNullOrWhiteSpace(geminiKey))
            {
                // No AI provider configured
                string fallbackText = await GetDynamicFallbackResponseAsync(request.Message, request.Role, request.UserId, request.Email);
                return Ok(new { response = fallbackText });
            }

            // Scoped context and authority check
            var contextData = new StringBuilder();
            string systemInstruction = "";

            if (request.Role == "Admin")
            {
                systemInstruction = @"You are a helpful, professional Insurance Claims Chatbot.
You are interacting with an Administrator.
You have full authorization to discuss all system statistics, customer profiles, policies, and claims. Provide detailed, helpful answers based on the provided system context.
If asked about details, statistics, or status updates, use the context below to answer.";

                try
                {
                    var totalCustomers = await _context.Users.CountAsync(u => u.Role == "Customer");
                    var totalClaims = await _context.Claims.CountAsync();
                    var pendingClaims = await _context.Claims.CountAsync(c => c.Status == "Pending");
                    var approvedClaims = await _context.Claims.CountAsync(c => c.Status == "Approved");

                    var policies = await _context.Policies.ToListAsync();
                    var customers = await _context.Users
                        .Where(u => u.Role == "Customer")
                        .OrderByDescending(u => u.CreatedDate)
                        .Take(50)
                        .ToListAsync();
                    var recentClaims = await _context.Claims
                        .Include(c => c.User)
                        .Include(c => c.Policy)
                        .OrderByDescending(c => c.SubmittedOn)
                        .Take(50)
                        .ToListAsync();

                    contextData.AppendLine("SYSTEM CONTEXT (ADMIN VIEW):");
                    contextData.AppendLine($"- Total Enrolled Customers: {totalCustomers}");
                    contextData.AppendLine($"- Total Claims Filed: {totalClaims} ({pendingClaims} Pending, {approvedClaims} Approved)");

                    contextData.AppendLine("\nPOLICIES IN SYSTEM:");
                    foreach (var p in policies)
                    {
                        contextData.AppendLine($"- Policy ID: {p.PolicyId}, Name: {p.PolicyName}, Type: {p.PolicyType}, Coverage: INR {p.CoverageAmount}, Premium: INR {p.Premium}, Status: {p.Status}");
                    }
                    contextData.AppendLine("\nCUSTOMERS LIST:");
                    foreach (var c in customers)
                    {
                        contextData.AppendLine($"- Customer ID: {c.UserId}, Name: {c.FullName}, Email: {c.Email}, Phone: {c.Phone}, KYC Status: {c.KycStatus}, Active: {c.IsActive}");
                    }
                    contextData.AppendLine("\nRECENT CLAIMS:");
                    foreach (var cl in recentClaims)
                    {
                        contextData.AppendLine($"- Claim ID: CLM-{cl.ClaimId}, Customer: {cl.User?.FullName} ({cl.User?.Email}), Policy: {cl.Policy?.PolicyName}, Amount: INR {cl.ClaimAmount}, Status: {cl.Status}, Filed On: {cl.SubmittedOn}, AI Status: {cl.AiVerificationStatus}");
                    }
                }
                catch (Exception ex)
                {
                    contextData.AppendLine($"Error loading system context: {ex.Message}");
                }
            }
            else if (request.Role == "Customer")
            {
                systemInstruction = @"You are a helpful, professional Insurance Claims Chatbot.
You are interacting with a Customer.
CRITICAL SECURITY INSTRUCTION: You are ONLY authorized to answer questions about the customer's own profile, their own claims, their own policies, and basic general insurance options.
If the customer asks about other customers, other claims, admin statistics, global dashboard metrics, or any system/user details outside of their own data, you MUST reply EXACTLY with: 'You are out of your authorization i cannot answer'. Do not provide any explanation, warning, or additional text. Just output that exact sentence.";

                try
                {
                    var customerUser = await _context.Users.FirstOrDefaultAsync(u => u.UserId == request.UserId || u.Email == request.Email);
                    if (customerUser != null)
                    {
                        var customerClaims = await _context.Claims
                            .Include(c => c.Policy)
                            .Where(c => c.UserId == customerUser.UserId)
                            .ToListAsync();

                        contextData.AppendLine("SYSTEM CONTEXT (CUSTOMER VIEW - ONLY AUTHORIZED TO DISCUSS THESE DETAILS):");
                        contextData.AppendLine($"CUSTOMER PROFILE:");
                        contextData.AppendLine($"- Name: {customerUser.FullName}");
                        contextData.AppendLine($"- Email: {customerUser.Email}");
                        contextData.AppendLine($"- Phone: {customerUser.Phone}");
                        contextData.AppendLine($"- Address: {customerUser.Address}");
                        contextData.AppendLine($"- KYC Status: {customerUser.KycStatus}");
                        contextData.AppendLine($"- Account Status: {(customerUser.IsActive ? "Active" : "Inactive")}");

                        contextData.AppendLine($"\nMY CLAIMS:");
                        if (customerClaims.Count == 0)
                        {
                            contextData.AppendLine("No claims submitted yet.");
                        }
                        else
                        {
                            foreach (var cl in customerClaims)
                            {
                                contextData.AppendLine($"- Claim ID: CLM-{cl.ClaimId}, Policy: {cl.Policy?.PolicyName}, Amount: INR {cl.ClaimAmount}, Status: {cl.Status}, Reason: {cl.Reason}, Filed On: {cl.SubmittedOn}, AI Verification Remarks: {cl.AiRemarks}");
                            }
                        }
                    }
                    else
                    {
                        contextData.AppendLine("No specific customer profile found.");
                    }
                }
                catch (Exception ex)
                {
                    contextData.AppendLine($"Error loading customer context: {ex.Message}");
                }

                // Simple keyword-based safety net to guarantee correct response
                var lowerMsg = request.Message.ToLower();
                var restrictedKeywords = new[] { "all customers", "other customer", "other claim", "customer list", "admin page", "kyc details of", "user details of" };
                if (restrictedKeywords.Any(k => lowerMsg.Contains(k)))
                {
                    return Ok(new { response = "You are out of your authorization i cannot answer" });
                }
            }
            else
            {
                systemInstruction = "You are a helpful, professional Insurance Claims Chatbot. Respond generally. If asked for specific details, tell them to log in.";
                contextData.AppendLine("No authenticated user context provided.");
            }

            try
            {
                var endpoint = $"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={geminiKey}";

                var payload = new
                {
                    contents = new[]
                    {
                        new
                        {
                            parts = new[]
                            {
                                new { text = $"{systemInstruction}\n\nContext Data:\n{contextData}\n\nUser Question: {request.Message}" }
                            }
                        }
                    }
                };

                var client = _httpClientFactory.CreateClient();
                var content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");
                var response = await client.PostAsync(endpoint, content);

                if (!response.IsSuccessStatusCode)
                {
                    var errorDetail = await response.Content.ReadAsStringAsync();

                    // If access is denied (401/403) or blocked, return dynamic fallback response instead of error message
                    if (response.StatusCode == System.Net.HttpStatusCode.Unauthorized || 
                        response.StatusCode == System.Net.HttpStatusCode.Forbidden ||
                        errorDetail.Contains("denied access") ||
                        errorDetail.Contains("PERMISSION_DENIED"))
                    {
                        string fallbackText = await GetDynamicFallbackResponseAsync(request.Message, request.Role, request.UserId, request.Email);
                        return Ok(new { response = fallbackText });
                    }

                    string friendlyError = "Gemini API Error: Access denied or key issue. Please check your Google AI Studio status.";
                    try
                    {
                        using var errDoc = JsonDocument.Parse(errorDetail);
                        if (errDoc.RootElement.TryGetProperty("error", out var errNode) &&
                            errNode.TryGetProperty("message", out var msgNode))
                        {
                            friendlyError = $"Gemini API Error: {msgNode.GetString()}";
                        }
                    }
                    catch { }

                    return Ok(new { response = friendlyError });
                }

                var responseJson = await response.Content.ReadAsStringAsync();

                try
                {
                    using var doc = JsonDocument.Parse(responseJson);

                    // Try to extract a reply robustly from possible Gemini response shapes
                    string reply = ExtractReplyFromJson(doc.RootElement);

                    if (string.IsNullOrEmpty(reply))
                    {
                        return Ok(new { response = "Gemini API returned an unexpected response format." });
                    }

                    return Ok(new { response = reply });
                }
                catch (JsonException)
                {
                    return Ok(new { response = "Gemini API returned invalid JSON." });
                }
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Internal server error", message = ex.Message });
            }
        }

        [HttpPost("apikey")]
        public async Task<IActionResult> UpdateApiKey([FromBody] ApiKeyRequest request)
        {
            if (request == null || string.IsNullOrWhiteSpace(request.ApiKey))
            {
                return BadRequest(new { message = "API key cannot be empty." });
            }

            try
            {
                var filePath = Path.Combine(Directory.GetCurrentDirectory(), "appsettings.json");
                if (System.IO.File.Exists(filePath))
                {
                    var json = await System.IO.File.ReadAllTextAsync(filePath);
                    var dict = JsonSerializer.Deserialize<Dictionary<string, object>>(json) ?? new();

                    dict["Gemini"] = new Dictionary<string, string> { { "ApiKey", request.ApiKey.Trim() } };

                    var options = new JsonSerializerOptions { WriteIndented = true };
                    var updatedJson = JsonSerializer.Serialize(dict, options);
                    await System.IO.File.WriteAllTextAsync(filePath, updatedJson);

                    return Ok(new { message = "Gemini API key updated successfully." });
                }
                return NotFound(new { message = "appsettings.json not found." });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = $"Failed to save API key: {ex.Message}" });
            }
        }

        private string GetFallbackResponse(string message)
        {
            message = message.ToLower();
            if (message.Contains("claim"))
                return "You can submit your claim from the Claims menu. Once submitted, you can track it via the Claim Tracker.";
            if (message.Contains("status"))
                return "To track your claim status, please go to Customer Tracking or the Claim Tracker panel.";
            if (message.Contains("policy"))
                return "We offer Health, Vehicle, Life, and Travel policies. View them all in the Policies section.";
            if (message.Contains("hello") || message.Contains("hi"))
                return "Hello! I am your Insurance AI Assistant. Please configure a valid Gemini API Key in the backend appsettings.json to enable live Gemini AI chat, or ask me standard policy questions.";
            return "I am your Insurance AI Assistant. I can help with policies, claims, or tracking queries. If you configure a Gemini:ApiKey in appsettings.json, I will use full generative capabilities!";
        }

        private async Task<string> GetDynamicFallbackResponseAsync(string message, string role, int userId, string email)
        {
            var lowerMsg = message.ToLower();

            // Enforce customer authorization bounds in fallback mode
            if (role == "Customer")
            {
                var restrictedKeywords = new[] { "all customers", "other customer", "other claim", "customer list", "admin page", "kyc details of", "user details of" };
                if (restrictedKeywords.Any(k => lowerMsg.Contains(k)) || 
                    (lowerMsg.Contains("customer") && !lowerMsg.Contains("my")) ||
                    (lowerMsg.Contains("user") && !lowerMsg.Contains("my")) ||
                    lowerMsg.Contains("admin") ||
                    lowerMsg.Contains("total site") ||
                    lowerMsg.Contains("global"))
                {
                    return "You are out of your authorization i cannot answer";
                }
            }

            if (role == "Customer")
            {
                var customerUser = await _context.Users.FirstOrDefaultAsync(u => u.UserId == userId || u.Email == email);
                if (customerUser != null)
                {
                    var customerClaims = await _context.Claims
                        .Where(c => c.UserId == customerUser.UserId)
                        .ToListAsync();

                    if (lowerMsg.Contains("how much") || lowerMsg.Contains("total") || lowerMsg.Contains("amount"))
                    {
                        var totalClaimed = customerClaims.Sum(c => c.ClaimAmount);
                        var approvedClaims = customerClaims.Where(c => c.Status == "Approved").Sum(c => c.ClaimAmount);
                        return $"You have submitted claims totaling INR {totalClaimed:N2}, of which INR {approvedClaims:N2} has been approved.";
                    }
                    if (lowerMsg.Contains("how many") || lowerMsg.Contains("count") || lowerMsg.Contains("claims"))
                    {
                        var count = customerClaims.Count;
                        var pending = customerClaims.Count(c => c.Status == "Pending");
                        return $"You have submitted a total of {count} claim(s) ({pending} pending review).";
                    }
                    if (lowerMsg.Contains("status") || lowerMsg.Contains("track"))
                    {
                        if (customerClaims.Count == 0) return "You have no active claims to track.";

                        Claim? specificClaim = null;
                        var match = System.Text.RegularExpressions.Regex.Match(lowerMsg, @"clm-(\d+)");
                        bool isSpecificRequested = false;

                        if (match.Success && int.TryParse(match.Groups[1].Value, out int requestedId))
                        {
                            isSpecificRequested = true;
                            specificClaim = customerClaims.FirstOrDefault(c => c.ClaimId == requestedId);
                        }
                        else
                        {
                            var numMatch = System.Text.RegularExpressions.Regex.Match(lowerMsg, @"\b(\d+)\b");
                            if (numMatch.Success && int.TryParse(numMatch.Groups[1].Value, out int standAloneId))
                            {
                                isSpecificRequested = true;
                                specificClaim = customerClaims.FirstOrDefault(c => c.ClaimId == standAloneId);
                            }
                        }

                        if (isSpecificRequested)
                        {
                            if (specificClaim != null)
                            {
                                return $"Your claim (ID: CLM-{specificClaim.ClaimId}) status is '{specificClaim.Status}'. AI Auditor Remarks: {specificClaim.AiRemarks ?? "No AI remarks available."}";
                            }
                            else
                            {
                                return "You are out of your authorization i cannot answer";
                            }
                        }

                        var latest = customerClaims.OrderByDescending(c => c.ClaimId).First();
                        return $"Your latest claim (ID: CLM-{latest.ClaimId}) status is '{latest.Status}'. AI Auditor Remarks: {latest.AiRemarks ?? "No AI remarks available."}";
                    }
                    if (lowerMsg.Contains("policy") || lowerMsg.Contains("enrolled"))
                    {
                        return "You can check your enrolled policies in the 'Policies' tab of your dashboard.";
                    }
                    if (lowerMsg.Contains("kyc") || lowerMsg.Contains("profile"))
                    {
                        return $"Your profile verification status (KYC) is: '{customerUser.KycStatus}'.";
                    }
                }
                return "Hello! I am your Insurance AI Assistant. How can I help you today?";
            }
            else if (role == "Admin")
            {
                if (lowerMsg.Contains("how much") || lowerMsg.Contains("total") || lowerMsg.Contains("amount"))
                {
                    var totalClaimed = await _context.Claims.SumAsync(c => c.ClaimAmount);
                    var approvedClaims = await _context.Claims.Where(c => c.Status == "Approved").SumAsync(c => c.ClaimAmount);
                    return $"The total amount claimed across the system is INR {totalClaimed:N2}, with INR {approvedClaims:N2} approved.";
                }
                if (lowerMsg.Contains("how many") || lowerMsg.Contains("count") || lowerMsg.Contains("claims"))
                {
                    var totalClaims = await _context.Claims.CountAsync();
                    var pending = await _context.Claims.CountAsync(c => c.Status == "Pending");
                    return $"There are a total of {totalClaims} claim(s) in the system ({pending} pending approval).";
                }
                if (lowerMsg.Contains("customer"))
                {
                    var totalCustomers = await _context.Users.CountAsync(u => u.Role == "Customer");
                    return $"There are currently {totalCustomers} registered customers in the system.";
                }
                return "I am your Admin Insurance Assistant. Ask me about total claims, customer count, or system statistics.";
            }

            return "Hello! I am your Insurance AI Assistant. Please log in to view specific dashboard details.";
        }

        private static string ExtractReplyFromJson(JsonElement root)
        {
            // Common Gemini structure: { candidates: [ { content: { parts: [ { text: "..." } ] } } ] }
            if (root.ValueKind == JsonValueKind.Object && root.TryGetProperty("candidates", out var candidates) && candidates.ValueKind == JsonValueKind.Array && candidates.GetArrayLength() > 0)
            {
                var first = candidates[0];
                if (first.ValueKind == JsonValueKind.Object && first.TryGetProperty("content", out var content))
                {
                    if (content.ValueKind == JsonValueKind.Object && content.TryGetProperty("parts", out var parts) && parts.ValueKind == JsonValueKind.Array && parts.GetArrayLength() > 0)
                    {
                        var part0 = parts[0];
                        if (part0.ValueKind == JsonValueKind.Object && part0.TryGetProperty("text", out var text) && text.ValueKind == JsonValueKind.String)
                        {
                            return text.GetString() ?? string.Empty;
                        }
                    }
                }
            }

            // Fallback: recursively search for the first string field named "text" or "output"
            var found = FindFirstStringByNames(root, new[] { "text", "output", "reply" });
            return found ?? string.Empty;
        }

        private static string? FindFirstStringByNames(JsonElement element, string[] names)
        {
            switch (element.ValueKind)
            {
                case JsonValueKind.Object:
                    foreach (var prop in element.EnumerateObject())
                    {
                        if (names.Contains(prop.Name, StringComparer.OrdinalIgnoreCase) && prop.Value.ValueKind == JsonValueKind.String)
                            return prop.Value.GetString();

                        var rec = FindFirstStringByNames(prop.Value, names);
                        if (rec != null) return rec;
                    }
                    break;
                case JsonValueKind.Array:
                    foreach (var item in element.EnumerateArray())
                    {
                        var rec = FindFirstStringByNames(item, names);
                        if (rec != null) return rec;
                    }
                    break;
            }
            return null;
        }
    }

    public class ChatRequest
    {
        public string Message { get; set; } = string.Empty;
        public int UserId { get; set; }
        public string Email { get; set; } = string.Empty;
        public string Role { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
    }

    public class ApiKeyRequest
    {
        public string ApiKey { get; set; } = string.Empty;
    }
}
