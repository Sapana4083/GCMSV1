using GCMS.Models.ViewModels;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Rendering;
using GCMS.Models.Entities;
using GCMS.Services.Interfaces;
using Microsoft.EntityFrameworkCore;
using GCMS.Data;
using GCMS.Helpers;
using GCMS.Models.Common;
using GCMS.Services;
using System.Globalization;
using System.Linq;


namespace GCMS.Controllers
{
    public class CaseRegistrationController : Controller
    {
        private const string SaveErrorMessage = "Unable to save case registration details. Please try again or contact support.";
        private readonly ICaseService _caseService;
        private readonly IDepartmentService _service;
        private readonly IRcsatDepartmentService _RcsatDeptservice;
        private readonly ICaseTypeService _CaseTypeservice;
        private readonly ICaseSubjectService _CaseSubjectService;
        private readonly ICasePurposeService _CasePurposeService;
        private readonly IBenchTypeService _BenchTypeService;
        private readonly IDistrictService _DistrictService;
        private readonly IDesignationService _DesignationService;
        private readonly IAdvocateService _AdvocateService;
        private readonly ILogger<CaseRegistrationController> _logger;


        public CaseRegistrationController(IDepartmentService service, IRcsatDepartmentService rcsatDeptservice, ICaseService caseService, ICaseTypeService caseTypeService, ICaseSubjectService caseSubjectService, ICasePurposeService casePurposeService, IBenchTypeService benchTypeService, IDistrictService districtService, IDesignationService designationService, IAdvocateService advocateService, ILogger<CaseRegistrationController> logger)
        {
            _service = service;
            _RcsatDeptservice = rcsatDeptservice;
            _caseService = caseService;
            _logger = logger;
            _CaseTypeservice = caseTypeService;
            _CaseSubjectService = caseSubjectService;
            _CasePurposeService = casePurposeService;
            _BenchTypeService = benchTypeService;
            _DistrictService = districtService;
            _DesignationService = designationService;
            _AdvocateService = advocateService;
        }

        #region View Page Case Registration
        [HttpGet]
        public async Task<IActionResult> CaseRegistrationList()
        {
            // Sirf shell view — data DataTables khud AJAX se lega
            return View();
        }

        [HttpPost]
        public async Task<IActionResult> GetCaseRegistrationListData()
        {
            int draw = Convert.ToInt32(Request.Form["draw"]);
            int start = Convert.ToInt32(Request.Form["start"]);
            int length = Convert.ToInt32(Request.Form["length"]);

            string? searchText = Request.Form["search[value]"];

            int rowCnt = length <= 0 ? 10 : length;
            int pageNo = (start / rowCnt) + 1;

            var data = await _caseService.GetCaseListAsync(pageNo, rowCnt, searchText);

            long totalRecords = data.Count > 0 ? data[0].TotalCount : 0;

            return Json(new
            {
                draw = draw,
                recordsTotal = totalRecords,
                recordsFiltered = totalRecords,
                data = data
            });
        }

        [HttpGet]
        public async Task<IActionResult> Index(long? id)
        {
            CaseRegistrationWizardViewModel vm;

            if (id.HasValue && id.Value > 0)
            {
                vm = await _caseService.GetFullCaseByIdAsync(id.Value)
                     ?? new CaseRegistrationWizardViewModel();
            }
            else
            {
                vm = new CaseRegistrationWizardViewModel();
            }

            await BindDropdowns(vm);

            return View(vm);
        }
        #endregion

        #region GetCaseDetails (view modal)
        [HttpGet]
        public async Task<JsonResult> GetCaseDetails(long id)
        {
            try
            {
                var vm = await _caseService.GetFullCaseByIdAsync(id);

                if (vm == null)
                    return Json(new { success = false, message = "Case not found." });

                var courtCode = HttpContext.Session.GetString("CourtCode") ?? "0";

                static Dictionary<long, string> Map<T>(IEnumerable<T>? items, Func<T, long> key, Func<T, string?> text)
                {
                    var d = new Dictionary<long, string>();
                    if (items == null) return d;
                    foreach (var i in items) d.TryAdd(key(i), text(i) ?? "");
                    return d;
                }

                static string? Name(Dictionary<long, string> d, long? id) =>
                    id.HasValue && d.TryGetValue(id.Value, out var n) ? n : null;

                static string? Dt(DateTime? v) => v?.ToString("dd/MM/yyyy");

                var depts = Map(await _RcsatDeptservice.GetDepartmentNameListAsync(), x => Convert.ToInt64(x.CmRcsatDeptId), x => x.DepEngHi);
                var caseTypes = Map(await _CaseTypeservice.GetCaseTypeAsync(1, 1000), x => Convert.ToInt64(x.CaseTypeMastId), x => x.CaseType);
                var subjects = Map(await _CaseSubjectService.GetCaseSubjectAsync(1, 1000), x => Convert.ToInt64(x.CaseSubjectId), x => x.SubjectEngHi);
                var purposes = Map(await _CasePurposeService.GetCasePurposeAsync(1, 1000), x => Convert.ToInt64(x.CasePurposeMastId), x => x.CasePurposeEng);
                var benches = Map(await _BenchTypeService.GetBenchDDL(1, 1000), x => Convert.ToInt64(x.BenchTypeMastId), x => x.BenchType);
                var districts = Map(await _DistrictService.GetAllAsync(1, 1000), x => Convert.ToInt64(x.DistrictMastId), x => x.DistNameHinEng);
                var designations = Map(await _DesignationService.GetAllAsync(1, 999999999), x => Convert.ToInt64(x.CmRcsatDesignTmpId), x => x.DesgEngHi);

                // Advocates: appellant + private + respondent (department wise) ek hi map me
                var advocates = new Dictionary<long, string>();
                void AddAdv(IEnumerable<GCMS.Models.AdvocateMaster>? list)
                {
                    if (list == null) return;
                    foreach (var a in list) advocates.TryAdd(Convert.ToInt64(a.MastRcsatAdvocateId), a.AdvEngHi ?? "");
                }
                AddAdv(await _AdvocateService.GetAdvocatesByCourtCodeAsync(courtCode));
                AddAdv(await _AdvocateService.GetPrivateAdvocatesAsync());
                if (vm.DepartmentId.HasValue)
                    AddAdv(await _AdvocateService.GetRespondentAdvocatesAsync(courtCode, vm.DepartmentId.Value));

                var parties = (vm.PrivateParties ?? new List<PrivatePartyRowViewModel>())
                    .Where(p => !string.IsNullOrWhiteSpace(p.PartyName) || !string.IsNullOrWhiteSpace(p.Designation) || p.AdvocateId != null)
                    .Select(p => new
                    {
                        name = p.PartyName,
                        designation = p.Designation,
                        advocate = Name(advocates, p.AdvocateId)
                    })
                    .ToList();

                return Json(new
                {
                    success = true,
                    data = new
                    {
                        caseNumber = vm.CaseNumber,
                        institutionDate = Dt(vm.InstitutionDate),
                        isImpugned = vm.IsImpungned ? "Yes" : "No",
                        impugnedDate = Dt(vm.DateofImpugnedOrder),
                        orderIssuedBy = Name(depts, vm.OrderIssuedById),
                        oldCaseNumber = vm.OldCaseNumber,
                        caseType = Name(caseTypes, vm.CaseTypeId),
                        caseSubject = Name(subjects, vm.CaseSubjectId),
                        casePurpose = Name(purposes, vm.CasePurposeId),
                        hearingDate = Dt(vm.HearingDate),
                        benchType = Name(benches, vm.BenchTypeId),
                        linkedCase = vm.LinkedCaseNumber,

                        appellantName = vm.AppellantName,
                        designation = Name(designations, vm.DesignationId),
                        district = Name(districts, vm.DistrictId),
                        mobile = vm.MobileNumber,
                        appellantAdvocate = Name(advocates, vm.AdvocateId),
                        appellantAdvocateEmail = vm.AdvocateEmail,
                        appellantAdvocateMobile = vm.AdvocateMobile,

                        respondentDepartment = Name(depts, vm.DepartmentId),
                        respondentAdvocate = Name(advocates, vm.RespondentAdvocateId),
                        respondentAdvocateEmail = vm.RespondentAdvocateEmail,
                        respondentAdvocateMobile = vm.RespondentAdvocateMobile,

                        privateParties = parties
                    }
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error loading case details.");
                return Json(new { success = false, message = "Unable to load case details." });
            }
        }
        #endregion

        #region SaveFullCaseRegistration
        [HttpPost]
        public async Task<JsonResult> SaveFullCaseRegistration(CaseRegistrationWizardViewModel model)
        {
            try
            {
                var errors = ValidateFullCaseRegistration(model);
                model.CourtCode = HttpContext.Session.GetString("CourtCode") ?? "0";
                if (errors.Any())
                {
                    return Json(new AjaxResponse
                    {
                        Success = false,
                        Message = string.Join("<br/>", errors)
                    });
                }

                long caseId = await _caseService.SaveFullCaseRegistrationAsync(
                    model,
                    User.Identity?.Name ?? "ADMIN");

                return Json(new AjaxResponse
                {
                    Success = true,
                    CaseId = caseId,
                    Message = "Case Registration Completed Successfully."
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error saving full case registration.");

                return Json(new AjaxResponse
                {
                    Success = false,
                    // TEMPORARY — debug ke baad hata dena
                    Message = ex.InnerException?.Message ?? ex.Message
                });
            }
        }
        #endregion

        #region ValidateFullCaseRegistration
        private static List<string> ValidateFullCaseRegistration(CaseRegistrationWizardViewModel model)
        {
            var errors = new List<string>();

            if (model.InstitutionDate == null) errors.Add("Institution Date is required.");
            if (string.IsNullOrWhiteSpace(model.CaseNumber)) errors.Add("Case Number is required.");
            if (model.CaseTypeId == null) errors.Add("Case Type is required.");
            if (model.CaseSubjectId == null) errors.Add("Case Subject is required.");
            if (model.CasePurposeId == null) errors.Add("Case Purpose is required.");
            if (model.HearingDate == null) errors.Add("Hearing Date is required.");
            if (model.BenchTypeId == null) errors.Add("Bench Type is required.");
            if (string.IsNullOrWhiteSpace(model.AppellantName)) errors.Add("Appellant Name is required.");
            if (model.DesignationId == null) errors.Add("Appellant Designation is required.");
            if (model.DistrictId == null) errors.Add("Appellant District is required.");
            if (model.DepartmentId == null) errors.Add("Respondent Department is required.");

            if (!string.IsNullOrWhiteSpace(model.CaseNumber))
            {
                var parts = model.CaseNumber.Split('/');
                if (model.CaseNumber.Length != 10 || parts.Length != 2 || parts[0].Length != 5 || parts[1].Length != 4)
                    errors.Add("Please enter valid Case Number. Format should be 12345/2026.");
            }

            if (model.IsImpungned && model.DateofImpugnedOrder == null)
                errors.Add("Date of Impugned Order is required.");

            if (model.DateofImpugnedOrder > model.InstitutionDate)
                errors.Add("Date of Impugned Order cannot be greater than Institution Date.");

            if (model.InstitutionDate > model.HearingDate)
                errors.Add("Hearing Date must be greater than or equal to Institution Date.");

            return errors;
        }
        #endregion

        #region StateList
        public async Task<IActionResult> StateList(int pageNo = 1, int rowCnt = 999999999)
        {
            var data =
                await _service.GetAllAsync(
                    pageNo,
                    rowCnt);

            ViewBag.PageNo = pageNo;
            ViewBag.RowCnt = rowCnt;

            return View(data);
        }
        #endregion

        #region BindDropdowns
        private async Task BindDropdowns(CaseRegistrationWizardViewModel vm)
        {

            //Department
            var orders = await _RcsatDeptservice.GetDepartmentNameListAsync();
            ViewBag.OrderList = orders;

            var casetype = await _CaseTypeservice.GetCaseTypeAsync(1, 1000);
            ViewBag.CaseTypeList = casetype;


            var casesubject = await _CaseSubjectService.GetCaseSubjectAsync(1, 1000);
            ViewBag.CaseSubjectList = casesubject;

            var casepurpose = await _CasePurposeService.GetCasePurposeAsync(1, 1000);
            ViewBag.CasePurposeList = casepurpose;

            var Bench = await _BenchTypeService.GetBenchDDL(1, 1000);
            ViewBag.BenchList = Bench;

            var District = await _DistrictService.GetAllAsync(1, 1000);
            ViewBag.DistrictList = District;

            var Designation = await _DesignationService.GetDesignationDDL(1, 1000);
            ViewBag.DesignationList = Designation;

            var allDesignations = await _DesignationService.GetAllAsync(1, 999999999);
            ViewBag.DesignationList = allDesignations
                .Where(d => d.InActive != "1")      // inactive hata do
                .ToList();

            var courtCode = HttpContext.Session.GetString("CourtCode") ?? "0";

            var AppleantAdvocate = await _AdvocateService.GetAdvocatesByCourtCodeAsync(courtCode.ToString());
            ViewBag.AppleantAdvocateList = AppleantAdvocate;

            var PrivateAdvocate = await _AdvocateService.GetPrivateAdvocatesAsync();
            ViewBag.PrivateAdvocateList = PrivateAdvocate;

    //        ViewBag.PrivateAdvocateList = PrivateAdvocate
    //.Where(a => a.InActive != "1") // agar inactive filter chahiye
    //.Select(a => new SelectListItem
    //{
    //    Value = a.MastRcsatAdvocateId.ToString(),
    //    Text = a.AdvName
    //})
    //.ToList();
        }

        #endregion

        #region GetRespondentAdvocates
        [HttpGet]
        public async Task<IActionResult> GetRespondentAdvocates(long departmentId)
        {
            try
            {
                var courtCode = HttpContext.Session.GetString("CourtCode") ?? "0";

                if (departmentId <= 0)
                {
                    return Json(new
                    {
                        success = false,
                        message = "Please select department."
                    });
                }

                // Respondent Advocates
                var respondentAdvocates =
                    await _AdvocateService.GetRespondentAdvocatesAsync(
                        courtCode,
                        departmentId
                    );

                return Json(new
                {
                    success = true,
                    data = respondentAdvocates
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error loading respondent advocates.");

                return Json(new
                {
                    success = false,
                    message = "Unable to load respondent advocates."
                });
            }
        }

        #endregion
    }
}