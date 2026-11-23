using GCMS.Models;
using GCMS.Repository.Interfaces;
using GCMS.Services.Interfaces;

namespace GCMS.Services
{
    public class PendingDecisionService : IPendingDecisionService
    {
        private readonly IPendingDecisionRepository _repository;

        public PendingDecisionService(IPendingDecisionRepository repository)
        {
            _repository = repository;
        }

        public Task<List<PendingDecisionCase>> SearchAsync(long caseTypeId, string year, string courtCode) =>
            _repository.SearchAsync(caseTypeId, year, courtCode);
    }
}