using GCMS.Models;

namespace GCMS.Repository.Interfaces
{
    public interface IWrongDecisionRepository
    {
        Task<List<WrongDecisionCaseItem>> GetDecidedCasesAsync(long caseTypeId, string courtCode);
        Task<WrongDecision?> GetCaseDetailsAsync(long caseRegId);
        Task<string> MakeUndecidedAsync(WrongDecision model, string courtCode, string userName);
    }
}