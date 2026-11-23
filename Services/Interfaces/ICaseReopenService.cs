using GCMS.Models;

namespace GCMS.Services.Interfaces
{
    public interface ICaseReopenService
    {
        Task<List<CaseReopenItem>> GetCasesAsync(long caseTypeId, bool decidedOnly);
        Task<CaseReopenInfo?> GetCaseInfoAsync(long caseRegId);
        Task<string> SaveAsync(CaseReopen model, string courtCode, string userName);
    }
}