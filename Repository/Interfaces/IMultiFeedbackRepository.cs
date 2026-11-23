using GCMS.Models;

namespace GCMS.Repository.Interfaces
{
    public interface IMultiFeedbackRepository
    {
        Task<long> SaveAsync(MultiFeedback model);
        Task<string?> GetAppellantAsync(string caseNo, long? caseTypeId);
    }
}