using GCMS.Models;
using GCMS.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace GCMS.Controllers
{
    public class WrongDecisionController : Controller
    {
        private readonly IWrongDecisionService _service;
        private readonly ICaseTypeService _caseTypeService;

        public WrongDecisionController(IWrongDecisionService service, ICaseTypeService caseTypeService)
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
        public async Task<JsonResult> GetCases(long caseTypeId)
        {
            var rows = await _service.GetDecidedCasesAsync(caseTypeId, GetCourtCode());
            return Json(rows);
        }

        [HttpGet]
        public async Task<JsonResult> GetCaseDetails(long caseRegId)
        {
            var d = await _service.GetCaseDetailsAsync(caseRegId);
            return Json(d);
        }

        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<JsonResult> Save([FromBody] WrongDecision model)
        {
            try
            {
                if (model.CaseTypeId == 0 || model.CaseRegId == 0)
                    return Json(new { success = false, message = "Case Type and Case No are required." });

                var user = HttpContext.Session.GetString("Username") ?? "SYSTEM";
                var msg = await _service.MakeUndecidedAsync(model, GetCourtCode(), user);

                return Json(new { success = true, message = "Case decision has been made undecided. " + msg });
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = ex.Message });
            }
        }

        private string GetCourtCode() => HttpContext.Session.GetString("CourtCode") ?? "0";
    }
}