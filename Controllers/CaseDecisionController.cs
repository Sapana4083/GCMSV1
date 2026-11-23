using GCMS.Models;
using GCMS.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;
using System.Text.Json;

namespace GCMS.Controllers
{
    public class CaseDecisionController : Controller
    {
        private readonly ICaseDecisionService _service;
        private readonly ICaseTypeService _caseTypeService;
        private readonly ICasePurposeService _purposeService;
        private readonly ICaseFeedbackService _caseFeedbackService;
        private readonly IWebHostEnvironment _env;

        public CaseDecisionController(
            ICaseDecisionService service,
            ICaseTypeService caseTypeService,
            ICasePurposeService purposeService,
            ICaseFeedbackService caseFeedbackService,
            IWebHostEnvironment env)
        {
            _service = service;
            _caseTypeService = caseTypeService;
            _purposeService = purposeService;
            _caseFeedbackService = caseFeedbackService;
            _env = env;
        }

        // caseId query param (Pending Decision page ke link se) optional
        [HttpGet]

        public async Task<IActionResult> Index(long? caseId)
        {
            ViewBag.CaseTypeList = await _caseTypeService.GetCaseTypeAsync(1, 1000);
            ViewBag.PurposeList = await _purposeService.GetCasePurposeAsync(1, 1000);
            ViewBag.MemberList = await _service.GetMembersAsync(GetCourtCode());
            ViewBag.CourtCode = GetCourtCode();

            // Pending page ke link se aaye to case prefill
            if (caseId.HasValue)
                ViewBag.Prefill = await _service.GetCaseInfoAsync(caseId.Value);

            return View();
        }

        [HttpGet]
        public async Task<JsonResult> GetCaseNos(long caseTypeId)
        {
            var rows = await _caseFeedbackService.GetCaseNosAsync(caseTypeId, null, GetCourtCode());
            return Json(rows);
        }

        [HttpGet]
        public async Task<JsonResult> GetCaseInfo(long caseRegId)
        {
            return Json(await _service.GetCaseInfoAsync(caseRegId));
        }

        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<JsonResult> Save([FromForm] CaseDecision model, [FromForm] string? membersJson)
        {
            try
            {
                if (model.CaseTypeId == 0 || string.IsNullOrWhiteSpace(model.CaseNo))
                    return Json(new { success = false, message = "Case Type and Case No are required." });

                if (model.DecisionDate == null)
                    return Json(new { success = false, message = "Decision Date is required." });

                if (!string.IsNullOrWhiteSpace(membersJson))
                    model.MemberIds = JsonSerializer.Deserialize<List<long>>(membersJson) ?? new();

                if (model.UploadFile is { Length: > 0 })
                {
                    var dir = Path.Combine(_env.WebRootPath, "uploads", "case-decision");
                    Directory.CreateDirectory(dir);

                    var stored = $"{Guid.NewGuid():N}_{Path.GetFileName(model.UploadFile.FileName)}";
                    await using var fs = new FileStream(Path.Combine(dir, stored), FileMode.Create);
                    await model.UploadFile.CopyToAsync(fs);

                    model.FileName = model.UploadFile.FileName;
                    model.FilePath = $"/uploads/case-decision/{stored}";
                }

                var user = HttpContext.Session.GetString("Username") ?? "SYSTEM";
                var id = await _service.SaveAsync(model, GetCourtCode(), user);

                return Json(new { success = true, message = "Case decision saved successfully. ID = " + id });
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = ex.Message });
            }
        }

        private string GetCourtCode() => HttpContext.Session.GetString("CourtCode") ?? "18143";
    }
}