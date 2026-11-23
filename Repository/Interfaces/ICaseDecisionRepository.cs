using GCMS.Models;

namespace GCMS.Repository.Interfaces
{
    public interface ICaseDecisionRepository
    {
        Task<CaseDecisionInfo?> GetCaseInfoAsync(long caseRegId);
        Task<List<MemberItem>> GetMembersAsync(string courtCode);
        Task<CaseDecision?> GetDecisionAsync(long decisionId);
        Task<long> SaveAsync(CaseDecision model, string courtCode, string userName);
    }
}