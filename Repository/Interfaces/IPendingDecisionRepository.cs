using GCMS.Models;

namespace GCMS.Repository.Interfaces
{
    public interface IPendingDecisionRepository
    {
        Task<List<PendingDecisionCase>> SearchAsync(long caseTypeId, string year, string courtCode);
    }
}