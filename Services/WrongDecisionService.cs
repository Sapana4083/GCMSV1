using GCMS.Models;
using GCMS.Repository.Interfaces;
using GCMS.Services.Interfaces;

namespace GCMS.Services
{
    public class WrongDecisionService : IWrongDecisionService
    {
        private readonly IWrongDecisionRepository _repository;

        public WrongDecisionService(IWrongDecisionRepository repository)
        {
            _repository = repository;
        }

        public Task<List<WrongDecisionCaseItem>> GetDecidedCasesAsync(long caseTypeId, string courtCode) =>
            _repository.GetDecidedCasesAsync(caseTypeId, courtCode);

        public Task<WrongDecision?> GetCaseDetailsAsync(long caseRegId) =>
            _repository.GetCaseDetailsAsync(caseRegId);

        public Task<string> MakeUndecidedAsync(WrongDecision model, string courtCode, string userName) =>
            _repository.MakeUndecidedAsync(model, courtCode, userName);
    }
}