using GCMS.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace GCMS.Controllers
{
    public class PendingDecisionController : Controller
    {
        private readonly IPendingDecisionService _service;
        private readonly ICaseTypeService _caseTypeService;

        public PendingDecisionController(IPendingDecisionService service, ICaseTypeService caseTypeService)
        {
            _service = service;
            _caseTypeService = caseTypeService;
        }

        [HttpGet]
        public async Task<IActionResult> Index()
        {
            ViewBag.CaseTypeList = await _caseTypeService.GetCaseTypeAsync(1, 1000);

            var current = DateTime.Today.Year;
            ViewBag.Years = Enumerable.Range(current - 20, 21).Reverse().ToList();

            return View();
        }

        [HttpGet]
        public async Task<JsonResult> Search(long caseTypeId, string year)
        {
            try
            {
                var courtCode = HttpContext.Session.GetString("CourtCode") ?? "";
                var data = await _service.SearchAsync(caseTypeId, year, courtCode);

                return Json(new
                {
                    success = true,
                    data = data.Select(d => new
                    {
                        d.CaseRegId,
                        d.CaseNo,
                        d.OldCaseNo,
                        d.CaseType,
                        d.CaseSubject,
                        d.CasePurpose,
                        d.BenchType,
                        HearingDate = d.HearingDate?.ToString("dd/MM/yyyy")
                    })
                });
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = ex.Message });
            }
        }
    }
}