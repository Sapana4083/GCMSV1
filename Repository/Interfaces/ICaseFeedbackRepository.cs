using GCMS.Models.ViewModels;

namespace GCMS.Repository.Interfaces
{
    public interface ICaseFeedbackRepository
    {
        Task<List<CaseFeedbackCaseNoItem>> GetCaseNosAsync(long caseTypeId, string? manualCaseNo, string courtCode); // Action 5
        Task<CaseFeedbackDetail?> GetCaseDetailsAsync(long caseId);                                                  // Action 2
        Task SaveAsync(CaseFeedbackViewModel model, string createdBy);                                               // Action 1
        Task UpdateAsync(CaseFeedbackViewModel model, string createdBy);                                             // Action 3
        Task<List<CaseFeedbackListItem>> GetListAsync(int pageNo, int pageSize, string? searchText);                 // Action 4
    }
}