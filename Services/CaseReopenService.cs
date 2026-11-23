using GCMS.Models;
using GCMS.Repository.Interfaces;
using GCMS.Services.Interfaces;

namespace GCMS.Services
{
    public class CaseReopenService : ICaseReopenService
    {
        private readonly ICaseReopenRepository _repository;

        public CaseReopenService(ICaseReopenRepository repository)
        {
            _repository = repository;
        }

        public Task<List<CaseReopenItem>> GetCasesAsync(long caseTypeId, bool decidedOnly) =>
            _repository.GetCasesAsync(caseTypeId, decidedOnly);

        public Task<CaseReopenInfo?> GetCaseInfoAsync(long caseRegId) =>
            _repository.GetCaseInfoAsync(caseRegId);

        public Task<string> SaveAsync(CaseReopen model, string courtCode, string userName) =>
            _repository.SaveAsync(model, courtCode, userName);
    }
}