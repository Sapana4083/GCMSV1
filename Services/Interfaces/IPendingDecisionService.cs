using GCMS.Models;

namespace GCMS.Services.Interfaces
{
    public interface IPendingDecisionService
    {
        Task<List<PendingDecisionCase>> SearchAsync(long caseTypeId, string year, string courtCode);
    }
}