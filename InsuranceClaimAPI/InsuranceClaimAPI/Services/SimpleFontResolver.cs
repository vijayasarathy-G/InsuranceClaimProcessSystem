using PdfSharp.Fonts;
using System;
using System.IO;

namespace InsuranceClaimAPI.Services
{
    public class SimpleFontResolver : IFontResolver
    {
        public FontResolverInfo? ResolveTypeface(string familyName, bool isBold, bool isItalic)
        {
            string name = familyName.ToLower();

            // Handle standard sans-serif / default families
            if (name == "arial" || name == "sans-serif" || name == "default" || name == "helvetica")
            {
                if (isBold && isItalic)
                    return new FontResolverInfo("Arial-BoldItalic");
                if (isBold)
                    return new FontResolverInfo("Arial-Bold");
                if (isItalic)
                    return new FontResolverInfo("Arial-Italic");
                
                return new FontResolverInfo("Arial-Regular");
            }

            // Fallback for any other requested font family
            if (isBold && isItalic)
                return new FontResolverInfo("Arial-BoldItalic");
            if (isBold)
                return new FontResolverInfo("Arial-Bold");
            if (isItalic)
                return new FontResolverInfo("Arial-Italic");

            return new FontResolverInfo("Arial-Regular");
        }

        public byte[]? GetFont(string faceName)
        {
            string fontPath = "";

            if (OperatingSystem.IsWindows())
            {
                var winDir = Environment.GetFolderPath(Environment.SpecialFolder.Windows);
                if (string.IsNullOrEmpty(winDir))
                {
                    winDir = Environment.GetEnvironmentVariable("windir") ?? "C:\\Windows";
                }
                var fontsFolder = Path.Combine(winDir, "Fonts");

                switch (faceName)
                {
                    case "Arial-Regular":
                        fontPath = Path.Combine(fontsFolder, "arial.ttf");
                        break;
                    case "Arial-Bold":
                        fontPath = Path.Combine(fontsFolder, "arialbd.ttf");
                        break;
                    case "Arial-Italic":
                        fontPath = Path.Combine(fontsFolder, "ariali.ttf");
                        break;
                    case "Arial-BoldItalic":
                        fontPath = Path.Combine(fontsFolder, "arialbi.ttf");
                        break;
                }
            }
            
            // If the file exists on Windows, load and return it
            if (!string.IsNullOrEmpty(fontPath) && File.Exists(fontPath))
            {
                try
                {
                    return File.ReadAllBytes(fontPath);
                }
                catch
                {
                    // ignore and try fallback
                }
            }

            // Fallback: look for common font files on Windows/Linux/OSX
            string[] fallbackPaths = new[]
            {
                "C:\\Windows\\Fonts\\arial.ttf",
                "C:\\Windows\\Fonts\\segoeui.ttf",
                "C:\\Windows\\Fonts\\calibri.ttf",
                "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
                "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
                "/usr/share/fonts/truetype/msttcorefonts/arial.ttf",
                "/Library/Fonts/Arial.ttf"
            };

            foreach (var path in fallbackPaths)
            {
                if (File.Exists(path))
                {
                    try
                    {
                        return File.ReadAllBytes(path);
                    }
                    catch
                    {
                        // ignore and try next
                    }
                }
            }

            // If we absolutely cannot find any font, throw a more detailed exception
            throw new Exception($"SimpleFontResolver could not load system font for '{faceName}'. Ensure system fonts are installed.");
        }
    }
}
