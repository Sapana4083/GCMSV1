using GCMS.Models;
using GCMS.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace GCMS.Controllers
{
    public class CaveatRegistrationController : Controller
    {
        private readonly ICaveatRegistrationService _service;

        public CaveatRegistrationController(ICaveatRegistrationService service)
        {
            _service = service;
        }

        [HttpGet]
        public async Task<IActionResult> Index()
        {
            ViewBag.Advocates = await _service.GetAdvocatesAsync();
            ViewBag.Departments = await _service.GetDepartmentsAsync();
            ViewBag.Designations = await _service.GetDesignationsAsync();
            return View();
        }

        [HttpGet]
        public async Task<JsonResult> CheckNumber(string manualNumber)
        {
            if (string.IsNullOrWhiteSpace(manualNumber)) return Json(new { exists = false });

            var row = await _service.GetByNumberAsync(manualNumber.Trim());
            return Json(new { exists = row != null });
        }

        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<JsonResult> Save([FromBody] CaveatRegistration model)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(model.ManualCaveatNumber)
                    || model.ReceivingDate == null
                    || string.IsNullOrWhiteSpace(model.CaveatType)
                    || model.AdvocateId == null
                    || model.ImpugnedOrderDate == null
                    || model.IssuerDeptId == null
                    || model.DesignationId == null)
                {
                    return Json(new { success = false, message = "Please fill all required fields." });
                }

                model.ManualCaveatNumber = model.ManualCaveatNumber.Trim();
                var id = await _service.SaveAsync(model);

                return Json(new { success = true, message = "Caveat registered successfully. ID = " + id });
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = ex.Message });
            }
        }
    }
}