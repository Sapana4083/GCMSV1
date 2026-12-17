using GCMS.Models.ViewModels;
using GCMS.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace GCMS.Controllers
{
    public class CauseListProcessController : Controller
    {
        private readonly ICauseListProcessService _service;

        public CauseListProcessController(ICauseListProcessService service)
        {
            _service = service;
        }

        [HttpGet]
        public IActionResult Index()
        {
            var model = new CauseListGenerateViewModel
            {
                CourtCode = HttpContext.Session.GetString("CourtCode") ?? "0",
                DocDate = DateTime.Today,
                HearingDate = DateTime.Today,
                //CauseListType = "R"
            };

            return View(model);
        }

        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<JsonResult> Generate(CauseListGenerateViewModel model)
        {
            try
            {
                model.CourtCode = HttpContext.Session.GetString("CourtCode") ?? model.CourtCode;
                model.UserName = HttpContext.Session.GetString("Username") ?? User.Identity?.Name ?? "SYSTEM";

                await _service.GenerateCauseListAsync(model);

                if (model.HearingDate.HasValue && model.HearingDate.Value.Date < DateTime.Today)
                {
                    ModelState.AddModelError(
                        nameof(model.HearingDate),
                        "Previous dates are not allowed."
                    );
                }

                await _service.GenerateCauseListAsync(model);



                return Json(new
                {
                    success = true,
                    message = "Cause List Generated Successfully."
                });
            }
            catch (Exception ex)
            {
                return Json(new
                {
                    success = false,
                    message = ex.Message
                });
            }
        }


        [HttpGet]
        public async Task<JsonResult> GetGeneratedList(DateTime hearingDate)
        {
            try
            {
                var courtCode = HttpContext.Session.GetString("CourtCode") ?? "0";
                var data = await _service.GetGeneratedListAsync(hearingDate, courtCode);

                return Json(new
                {
                    success = true,
                    total = data.Count,
                    data
                });
            }
            catch (Exception ex)
            {
                return Json(new
                {
                    success = false,
                    message = ex.Message
                });
            }
        }
    }
}