using GCMS.Models;
using GCMS.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace GCMS.Controllers
{
    public class CaseReopenController : Controller
    {
        private readonly ICaseReopenService _service;
        private readonly ICaseTypeService _caseTypeService;

        public CaseReopenController(ICaseReopenService service, ICaseTypeService caseTypeService)
        {
            _service = service;
            _caseTypeService = caseTypeService;
        }

        [HttpGet]
        public async Task<IActionResult> Index()
        {
            ViewBag.CaseTypeList = await _caseTypeService.GetCaseTypeAsync(1, 1000);
            return View();
        }

        [HttpGet]
        public async Task<JsonResult> GetCases(long caseTypeId, bool decidedOnly)
        {
            return Json(await _service.GetCasesAsync(caseTypeId, decidedOnly));
        }

        [HttpGet]
        public async Task<JsonResult> GetCaseInfo(long caseRegId)
        {
            var d = await _service.GetCaseInfoAsync(caseRegId);
            if (d == null) return Json(null);

            return Json(new
            {
                d.AppellantName,
                d.RespondentDept,
                d.AdvocateName,
                DecisionDate = d.DecisionDate?.ToString("yyyy-MM-dd"),
                d.DecisionType
            });
        }

        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<JsonResult> Save([FromBody] CaseReopen model)
        {
            try
            {
                if (model.CaseTypeId == 0 || model.CaseRegId == 0)
                    return Json(new { success = false, message = "Case Type and Case No are required." });

                var user = HttpContext.Session.GetString("Username") ?? "SYSTEM";
                var msg = await _service.SaveAsync(model, HttpContext.Session.GetString("CourtCode") ?? "0", user);

                return Json(new { success = true, message = msg });
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = ex.Message });
            }
        }
    }
}