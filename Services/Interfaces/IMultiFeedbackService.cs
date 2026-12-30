using GCMS.Models;

namespace GCMS.Services.Interfaces
{
    public interface IMultiFeedbackService
    {
        Task<List<long>> SaveAsync(MultiFeedback model, string userName);
        Task<string> UpdateAsync(long updateId, DateTime? hearingDate, MultiFeedbackRow row, string userName);
        Task<MultiFeedbackListItem?> GetByIdAsync(long updateId);
        Task<List<MultiFeedbackListItem>> GetListAsync(int pageNo, int pageSize, string? search);
        Task<MultiFeedbackFetchResult> FetchByDateAsync(DateTime hearingDate, string userName);
        Task<string?> GetAppellantAsync(string caseNo, long? caseTypeId);
    }
}