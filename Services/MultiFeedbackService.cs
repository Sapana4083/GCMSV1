using GCMS.Models;
using GCMS.Repository.Interfaces;
using GCMS.Services.Interfaces;

namespace GCMS.Services
{
    public class MultiFeedbackService : IMultiFeedbackService
    {
        private readonly IMultiFeedbackRepository _repository;

        public MultiFeedbackService(IMultiFeedbackRepository repository)
        {
            _repository = repository;
        }

        public Task<long> SaveAsync(MultiFeedback model) => _repository.SaveAsync(model);

        public Task<string?> GetAppellantAsync(string caseNo, long? caseTypeId) =>
            _repository.GetAppellantAsync(caseNo, caseTypeId);
    }
}