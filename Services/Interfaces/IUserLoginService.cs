using GCMS.Models;

namespace GCMS.Services.Interfaces
{
    public interface IUserLoginService
    {
        Task<(long Id, string Status)> SaveAsync(UserLogin model);
    }
}