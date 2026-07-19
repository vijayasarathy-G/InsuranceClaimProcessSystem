using Microsoft.OpenApi.Models;
using Swashbuckle.AspNetCore.SwaggerGen;
using System.Collections.Generic;

namespace InsuranceClaimAPI.Swagger
{
    public class AddChatApiKeyHeaderOperationFilter : IOperationFilter
    {
        public void Apply(OpenApiOperation operation, OperationFilterContext context)
        {
            if (operation == null || context == null || context.ApiDescription == null)
                return;

            var path = context.ApiDescription.RelativePath ?? string.Empty;
            // Apply only to chat endpoints
            if (!path.StartsWith("api/chat", System.StringComparison.OrdinalIgnoreCase))
                return;

            operation.Parameters ??= new List<OpenApiParameter>();

            operation.Parameters.Add(new OpenApiParameter
            {
                Name = "X-HF-Key",
                In = ParameterLocation.Header,
                Required = false,
                Schema = new OpenApiSchema { Type = "string" },
                Description = "Hugging Face API key (optional). Use to test HF provider in this request."
            });

            operation.Parameters.Add(new OpenApiParameter
            {
                Name = "X-Gemini-Key",
                In = ParameterLocation.Header,
                Required = false,
                Schema = new OpenApiSchema { Type = "string" },
                Description = "Google Gemini API key (optional). Use to test Gemini provider in this request."
            });
        }
    }
}
