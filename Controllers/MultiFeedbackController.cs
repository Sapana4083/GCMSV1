using GCMS.Models;
using GCMS.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace GCMS.Controllers
{
    public class MultiFeedbackController : Controller
    {
        private readonly IMultiFeedbackService _service;
        private readonly ICaseTypeService _caseTypeService;
        private readonly ICasePurposeService _purposeService;
        private readonly ICaseFeedbackService _caseFeedbackService;

        public MultiFeedbackController(
            IMultiFeedbackService service,
            ICaseTypeService caseTypeService,
            ICasePurposeService purposeService,
            ICaseFeedbackService caseFeedbackService)
        {
            _service = service;
            _caseTypeService = caseTypeService;
            _purposeService = purposeService;
            _caseFeedbackService = caseFeedbackService;
        }

        [HttpGet]
        public async Task<IActionResult> Index()
        {
            ViewBag.CaseTypeList = await _caseTypeService.GetCaseTypeAsync(1, 1000);
            ViewBag.CasePurposeList = await _purposeService.GetCasePurposeAsync(1, 1000);
            return View();
        }

        [HttpGet]
        public async Task<JsonResult> GetCaseNos(long caseTypeId)
        {
            var rows = await _caseFeedbackService.GetCaseNosAsync(caseTypeId, null, GetCourtCode());
            return Json(rows);
        }

        [HttpGet]
        public async Task<JsonResult> GetAppellant(string caseNo, long? caseTypeId)
        {
            var name = await _service.GetAppellantAsync(caseNo, caseTypeId);
            return Json(new { appellantName = name });
        }

        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<JsonResult> Save([FromBody] MultiFeedback model)
        {
            try
            {
                if (model.HearingDate == null)
                    return Json(new { success = false, message = "Hearing Date is required." });

                model.Rows = model.Rows
                    .Where(r => r.CaseTypeId != null || !string.IsNullOrWhiteSpace(r.CaseNo)).ToList();

                if (model.Rows.Count == 0)
                    return Json(new { success = false, message = "At least one feedback row is required." });

                if (model.Rows.Any(r => r.CaseTypeId == null || string.IsNullOrWhiteSpace(r.CaseNo)
                    || string.IsNullOrWhiteSpace(r.AppellantName) || r.PurposeId == null))
                    return Json(new { success = false, message = "Case Type, Case No, Appellant Name and Purpose are required in every row." });

                var id = await _service.SaveAsync(model);
                return Json(new { success = true, message = "Saved successfully. Update ID = " + id });
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = ex.Message });
            }
        }

        private string GetCourtCode() => HttpContext.Session.GetString("CourtCode") ?? "0";
    }
}