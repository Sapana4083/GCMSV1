using GCMS.Models;

namespace GCMS.Services.Interfaces
{
    public interface ICaveatRegistrationService
    {
        Task<CaveatRegistration?> GetByNumberAsync(string manualNumber);
        Task<long> SaveAsync(CaveatRegistration model);
        Task<List<CaveatLookupItem>> GetAdvocatesAsync();
        Task<List<CaveatLookupItem>> GetDepartmentsAsync();
        Task<List<CaveatLookupItem>> GetDesignationsAsync();
    }
}