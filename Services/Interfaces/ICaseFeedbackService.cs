using GCMS.Models.ViewModels;

namespace GCMS.Services.Interfaces
{
    public interface ICaseFeedbackService
    {
        Task<List<CaseFeedbackCaseNoItem>> GetCaseNosAsync(long caseTypeId, string? manualCaseNo, string courtCode);
        Task<CaseFeedbackDetail?> GetCaseDetailsAsync(long caseId);
        Task SaveAsync(CaseFeedbackViewModel model, string createdBy);
        Task UpdateAsync(CaseFeedbackViewModel model, string createdBy);
        Task<List<CaseFeedbackListItem>> GetListAsync(int pageNo, int pageSize, string? searchText);
    }
}