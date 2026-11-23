using GCMS.Models;

namespace GCMS.Repository.Interfaces
{
    public interface IUserLoginRepository
    {
        Task<(long Id, string Status)> SaveAsync(UserLogin model);
    }
}