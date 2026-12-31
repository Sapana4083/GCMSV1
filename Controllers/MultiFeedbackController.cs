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

        // ACTION 1
        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<JsonResult> Save([FromBody] MultiFeedback model)
        {
            try
            {
                if (model.HearingDate == null)
                    return Json(new { success = false, message = "Hearing Date is required." });

                if (model.HearingDate.Value.Date < DateTime.Today)
                    return Json(new { success = false, message = "Hearing Date cannot be in the past." });

                if (model.NextHearingDate == null)
                    return Json(new { success = false, message = "Next Hearing Date is required." });

                if (model.NextHearingDate.Value.Date <= DateTime.Today)
                    return Json(new { success = false, message = "Next Hearing Date must be after today." });

                model.Rows = (model.Rows ?? new())
                    .Where(r => r.CaseTypeId != null || !string.IsNullOrWhiteSpace(r.CaseNo)).ToList();

                if (model.Rows.Count == 0)
                    return Json(new { success = false, message = "At least one feedback row is required." });

                if (model.Rows.Any(r => r.CaseTypeId == null || string.IsNullOrWhiteSpace(r.CaseNo)
                    || string.IsNullOrWhiteSpace(r.AppellantName) || r.PurposeId == null))
                    return Json(new { success = false, message = "Case Type, Case No, Appellant Name and Purpose are required in every row." });

                var ids = await _service.SaveAsync(model, GetUserName());

                return Json(new
                {
                    success = true,
                    updateIds = ids,
                    message = "Saved successfully. Update ID = " + string.Join(", ", ids)
                });
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = ex.Message });
            }
        }

        // ACTION 2
        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<JsonResult> Update(long updateId, DateTime? hearingDate, [FromBody] MultiFeedbackRow row)
        {
            try
            {
                if (updateId <= 0 || string.IsNullOrWhiteSpace(row?.CaseNo))
                    return Json(new { success = false, message = "Update ID and Case No are required." });

                var msg = await _service.UpdateAsync(updateId, hearingDate, row, GetUserName());
                return Json(new { success = true, message = msg });
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = ex.Message });
            }
        }

        // ACTION 3
        [HttpGet]
        public async Task<JsonResult> Get(long id)
        {
            try
            {
                var item = await _service.GetByIdAsync(id);
                return Json(new { success = item != null, data = item });
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = ex.Message });
            }
        }

        // ACTION 4 (DataTables server-side)
        [HttpPost]
        public async Task<JsonResult> GetListData()
        {
            int draw = Convert.ToInt32(Request.Form["draw"]);
            int start = Convert.ToInt32(Request.Form["start"]);
            int length = Convert.ToInt32(Request.Form["length"]);
            string? search = Request.Form["search[value]"];

            int size = length <= 0 ? 10 : length;
            int page = (start / size) + 1;

            var data = await _service.GetListAsync(page, size, search);
            long total = data.Count > 0 ? data[0].TotalCount : 0;

            return Json(new { draw, recordsTotal = total, recordsFiltered = total, data });
        }

        // ACTION 5
        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<JsonResult> FetchByDate(DateTime hearingDate)
        {
            try
            {
                if (hearingDate.Date < DateTime.Today)
                    return Json(new { success = false, message = "Hearing Date cannot be in the past." });

                var r = await _service.FetchByDateAsync(hearingDate, GetUserName());

                if (r.Rows.Count == 0)
                    return Json(new { success = false, message = "No cases found for this hearing date." });

                return Json(new { success = true, updateId = r.UpdateId, message = r.Status, rows = r.Rows });
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = ex.Message });
            }
        }

        private string GetCourtCode() => HttpContext.Session.GetString("CourtCode") ?? "0";

        private string GetUserName() =>
            HttpContext.Session.GetString("Username") ?? User.Identity?.Name ?? "SYSTEM";
    }
}