using GCMS.Models;

namespace GCMS.Services.Interfaces
{
    public interface IMultiFeedbackService
    {
        Task<long> SaveAsync(MultiFeedback model);
        Task<string?> GetAppellantAsync(string caseNo, long? caseTypeId);
    }
}