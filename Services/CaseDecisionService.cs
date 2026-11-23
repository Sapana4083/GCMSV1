using GCMS.Models;
using GCMS.Repository.Interfaces;
using GCMS.Services.Interfaces;

namespace GCMS.Services
{
    public class CaseDecisionService : ICaseDecisionService
    {
        private readonly ICaseDecisionRepository _repository;

        public CaseDecisionService(ICaseDecisionRepository repository)
        {
            _repository = repository;
        }

        public Task<CaseDecisionInfo?> GetCaseInfoAsync(long caseRegId) => _repository.GetCaseInfoAsync(caseRegId);
       
        public Task<long> SaveAsync(CaseDecision model, string courtCode, string userName) =>
            _repository.SaveAsync(model, courtCode, userName);

        public Task<List<MemberItem>> GetMembersAsync(string courtCode = "18143") => _repository.GetMembersAsync(courtCode);
        public Task<CaseDecision?> GetDecisionAsync(long decisionId) => _repository.GetDecisionAsync(decisionId);
    }
}