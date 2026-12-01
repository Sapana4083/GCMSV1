using GCMS.Models;

namespace GCMS.Repository.Interfaces
{
    public interface ICaveatRegistrationRepository
    {
        Task<CaveatRegistration?> GetByNumberAsync(string manualNumber);
        Task<long> SaveAsync(CaveatRegistration model);
        Task<List<CaveatLookupItem>> GetAdvocatesAsync();
        Task<List<CaveatLookupItem>> GetDepartmentsAsync();
        Task<List<CaveatLookupItem>> GetDesignationsAsync();
    }
}