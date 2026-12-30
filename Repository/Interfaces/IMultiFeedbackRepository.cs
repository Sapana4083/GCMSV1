using GCMS.Models;

namespace GCMS.Repository.Interfaces
{
    public interface IMultiFeedbackRepository
    {
        Task<List<long>> SaveAsync(MultiFeedback model, string userName);              // Action 1 (per row)
        Task<string> UpdateAsync(long updateId, DateTime? hearingDate, MultiFeedbackRow row, string userName); // Action 2
        Task<MultiFeedbackListItem?> GetByIdAsync(long updateId);                       // Action 3
        Task<List<MultiFeedbackListItem>> GetListAsync(int pageNo, int pageSize, string? search); // Action 4
        Task<MultiFeedbackFetchResult> FetchByDateAsync(DateTime hearingDate, string userName);   // Action 5
        Task<string?> GetAppellantAsync(string caseNo, long? caseTypeId);
    }
}