using GCMS.Models;

namespace GCMS.Services.Interfaces
{
    public interface IUserLoginService
    {
        Task<(long Id, string Status)> SaveAsync(UserLogin model);
        Task<List<UserLookupItem>> GetCourtTypesAsync();
        Task<List<UserLookupItem>> GetCourtOfficesAsync();
    }
}