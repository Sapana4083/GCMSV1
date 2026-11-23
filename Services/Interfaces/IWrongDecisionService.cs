using GCMS.Models;

namespace GCMS.Services.Interfaces
{
    public interface IWrongDecisionService
    {
        Task<List<WrongDecisionCaseItem>> GetDecidedCasesAsync(long caseTypeId, string courtCode);
        Task<WrongDecision?> GetCaseDetailsAsync(long caseRegId);
        Task<string> MakeUndecidedAsync(WrongDecision model, string courtCode, string userName);
    }
}