using GCMS.Models.ViewModels;
using GCMS.Repository.Interfaces;
using GCMS.Services.Interfaces;

namespace GCMS.Services
{
    public class CaseFeedbackService : ICaseFeedbackService
    {
        private readonly ICaseFeedbackRepository _repository;

        public CaseFeedbackService(ICaseFeedbackRepository repository)
        {
            _repository = repository;
        }

        public Task<List<CaseFeedbackCaseNoItem>> GetCaseNosAsync(long caseTypeId, string? manualCaseNo, string courtCode) =>
            _repository.GetCaseNosAsync(caseTypeId, manualCaseNo, courtCode);

        public Task<CaseFeedbackDetail?> GetCaseDetailsAsync(long caseId) =>
            _repository.GetCaseDetailsAsync(caseId);

        public Task SaveAsync(CaseFeedbackViewModel model, string createdBy) =>
            _repository.SaveAsync(model, createdBy);

        public Task UpdateAsync(CaseFeedbackViewModel model, string createdBy) =>
            _repository.UpdateAsync(model, createdBy);

        public Task<List<CaseFeedbackListItem>> GetListAsync(int pageNo, int pageSize, string? searchText) =>
            _repository.GetListAsync(pageNo, pageSize, searchText);
    }
}