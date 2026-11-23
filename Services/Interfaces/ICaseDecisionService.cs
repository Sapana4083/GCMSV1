using GCMS.Models;

namespace GCMS.Services.Interfaces
{
    public interface ICaseDecisionService
    {
        Task<CaseDecisionInfo?> GetCaseInfoAsync(long caseRegId);
     
        Task<long> SaveAsync(CaseDecision model, string courtCode, string userName);
        Task<List<MemberItem>> GetMembersAsync(string courtCode);
        Task<CaseDecision?> GetDecisionAsync(long decisionId);
    }
}