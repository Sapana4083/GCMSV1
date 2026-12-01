using GCMS.Models;
using GCMS.Repository.Interfaces;
using GCMS.Services.Interfaces;

namespace GCMS.Services
{
    public class CaveatRegistrationService : ICaveatRegistrationService
    {
        private readonly ICaveatRegistrationRepository _repository;
        private readonly IAdvocateService _advocateService;
        private readonly IRcsatDepartmentService _rcsatDepartmentService;   // interface naam confirm karo
        private readonly IDesignationService _designationService;

        public CaveatRegistrationService(
            ICaveatRegistrationRepository repository,
            IAdvocateService advocateService,
            IRcsatDepartmentService rcsatDepartmentService,
            IDesignationService designationService)
        {
            _repository = repository;
            _advocateService = advocateService;
            _rcsatDepartmentService = rcsatDepartmentService;
            _designationService = designationService;
        }

        public Task<CaveatRegistration?> GetByNumberAsync(string manualNumber) =>
            _repository.GetByNumberAsync(manualNumber);

        public Task<long> SaveAsync(CaveatRegistration model) =>
            _repository.SaveAsync(model);

        public async Task<List<CaveatLookupItem>> GetAdvocatesAsync()
        {
            var list = await _advocateService.GetPrivateAdvocatesAsync();
            return list.Select(a => new CaveatLookupItem
            {
                Id = a.MastRcsatAdvocateId,
                Name = a.AdvEngHi ?? a.AdvName ?? a.AdvNameHi
            }).ToList();
        }

        public async Task<List<CaveatLookupItem>> GetDepartmentsAsync()
        {
            var list = await _rcsatDepartmentService.GetDepartmentNameListAsync();
            return list.Select(d => new CaveatLookupItem
            {
                Id = d.CmRcsatDeptId,              // model ki ID property
                Name = d.DepEngHi    // model ki name properties
            }).ToList();
        }

        //public async Task<List<CaveatLookupItem>> GetDesignationsAsync()
        //{
        //    var list = await _designationService.GetDesignationDDL(1, 1000);
        //    return list.Select(d => new CaveatLookupItem
        //    {
        //        Id = d.CmRcsatDesignTmpId,             // model ki ID property
        //        Name = d.DesgEngHi              // model ki name property
        //    }).ToList();
        //}
    }
}