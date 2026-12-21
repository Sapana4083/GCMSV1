using GCMS.Models;
using GCMS.Repository.Interfaces;
using GCMS.Services.Interfaces;

namespace GCMS.Services
{
    public class UserLoginService : IUserLoginService
    {
        private readonly IUserLoginRepository _repository;

        public UserLoginService(IUserLoginRepository repository)
        {
            _repository = repository;
        }

        public Task<(long Id, string Status)> SaveAsync(UserLogin model) => _repository.SaveAsync(model);
        public Task<List<UserLookupItem>> GetCourtTypesAsync() => _repository.GetCourtTypesAsync();
        public Task<List<UserLookupItem>> GetCourtOfficesAsync() => _repository.GetCourtOfficesAsync();
    }
}