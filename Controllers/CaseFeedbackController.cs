using GCMS.Models.ViewModels;
using GCMS.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;
using System.Text;

namespace GCMS.Controllers
{
    public class CaseFeedbackController : Controller
    {
        private readonly ICaseTypeService _caseTypeService;
        private readonly ICasePurposeService _casePurposeService;
        private readonly ICaseFeedbackService _caseFeedbackService;
        private readonly IConfiguration _configuration;

        private const long MaxFileSizeBytes = 1 * 1024 * 1024; // 1 MB

        public CaseFeedbackController(
            ICaseTypeService caseTypeService,
            ICasePurposeService casePurposeService,
            ICaseFeedbackService caseFeedbackService,
            IConfiguration configuration)
        {
            _caseTypeService = caseTypeService;
            _casePurposeService = casePurposeService;
            _caseFeedbackService = caseFeedbackService;
            _configuration = configuration;
        }

        [HttpGet]
        public async Task<IActionResult> Index()
        {
            await BindDropdowns();
            return View(new CaseFeedbackViewModel());
        }

        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> Index(CaseFeedbackViewModel model)
        {
            if (!ModelState.IsValid)
            {
                await BindDropdowns();
                return View(model);
            }

            try
            {
                var courtCode = HttpContext.Session.GetString("CourtCode") ?? "";

                var upload = await SaveUploadedFileAsync(model.UploadFiles, courtCode, model.CaseNo);

                if (upload.Error != null)
                {
                    ModelState.AddModelError(string.Empty, upload.Error);
                    await BindDropdowns();
                    return View(model);
                }

                model.SavedFileName = upload.FileName;   // AXPFILE_DEMO
                model.SavedFilePath = upload.FolderPath; // AXPFILEPATH_DEMO

                var userName = HttpContext.Session.GetString("Username") ?? User.Identity?.Name ?? "SYSTEM";

                await _caseFeedbackService.SaveAsync(model, userName);

                TempData["SuccessMessage"] = "Case feedback saved successfully.";

                return RedirectToAction(nameof(Index));
            }
            catch (Exception ex)
            {
                ModelState.AddModelError(string.Empty, ex.Message);
                await BindDropdowns();
                return View(model);
            }
        }

        [HttpGet]
        public async Task<JsonResult> GetCaseDetails(long caseId)
        {
            var d = await _caseFeedbackService.GetCaseDetailsAsync(caseId);
            if (d == null) return Json(new { found = false });

            return Json(new
            {
                found = true,
                details = d.ToDetailsText(),
                casePurposeId = d.CasePurposeId,
                hearingDate = d.HearingDate?.ToString("yyyy-MM-dd")
            });
        }

        [HttpGet]
        public async Task<IActionResult> GetCaseNos(long caseTypeId, string? manualCaseNo)
        {
            var courtCode = HttpContext.Session.GetString("CourtCode") ?? "0";

            var rows = await _caseFeedbackService.GetCaseNosAsync(caseTypeId, manualCaseNo, courtCode);

            return Json(rows);
        }

        private async Task BindDropdowns()
        {
            ViewBag.CaseTypeList = await _caseTypeService.GetCaseTypeAsync(1, 1000);
            ViewBag.CasePurposeList = await _casePurposeService.GetCasePurposeAsync(1, 1000);
        }

        // Sirf PDF, max 1 MB, ek hi file. Server share: ...\RCSAT\casefeedback\{courtCode}\
        private async Task<(string? FileName, string? FolderPath, string? Error)> SaveUploadedFileAsync(
            List<IFormFile>? files, string courtCode, string? caseNo)
        {
            var selected = files?.Where(f => f != null && f.Length > 0).ToList() ?? new List<IFormFile>();

            // File optional hai
            if (selected.Count == 0)
                return (null, null, null);

            if (selected.Count > 1)
                return (null, null, "Only one PDF file can be uploaded.");

            var file = selected[0];

            // Size
            if (file.Length > MaxFileSizeBytes)
                return (null, null, "File size must not exceed 1 MB.");

            // Extension
            var originalName = Path.GetFileName(file.FileName);
            if (!string.Equals(Path.GetExtension(originalName), ".pdf", StringComparison.OrdinalIgnoreCase))
                return (null, null, "Only PDF files are allowed.");

            // Asli content PDF hai ya nahi ("%PDF-" se shuru hota hai)
            var header = new byte[5];
            await using (var probe = file.OpenReadStream())
            {
                var read = await probe.ReadAsync(header, 0, header.Length);
                if (read < 5 || Encoding.ASCII.GetString(header) != "%PDF-")
                    return (null, null, "Invalid PDF file.");
            }

            // Court code sirf digits (path tampering se bachne ke liye)
            if (string.IsNullOrWhiteSpace(courtCode) || !courtCode.All(char.IsDigit))
                return (null, null, "Court code is invalid. Please login again.");

            var basePath = _configuration["FileStorage:CaseFeedbackPath"]
                           ?? @"\\172.22.204.24\gcms_axpert\RCSAT\casefeedback";

            var folder = Path.Combine(basePath, courtCode);
            Directory.CreateDirectory(folder);

            // 00001/2026 -> 00001_2026
            var casePart = string.IsNullOrWhiteSpace(caseNo)
                ? "case"
                : new string(caseNo.Select(c => char.IsLetterOrDigit(c) ? c : '_').ToArray());

            var safeOriginal = string.Concat(
                Path.GetFileNameWithoutExtension(originalName)
                    .Select(c => Path.GetInvalidFileNameChars().Contains(c) ? '_' : c));

            var storedName = $"{casePart}_{DateTime.Now:ddMMMyyHHmmss}_{safeOriginal}.pdf";
            var fullPath = Path.Combine(folder, storedName);

            await using (var stream = new FileStream(fullPath, FileMode.CreateNew))
            {
                await file.CopyToAsync(stream);
            }

            // Axpert jaisa: folder path trailing "\" ke saath
            return (storedName, folder + Path.DirectorySeparatorChar, null);
        }
    }
}