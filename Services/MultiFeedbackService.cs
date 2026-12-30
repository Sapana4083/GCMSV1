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

        public Task<List<long>> SaveAsync(MultiFeedback model, string userName) =>
            _repository.SaveAsync(model, userName);

        public Task<string> UpdateAsync(long updateId, DateTime? hearingDate, MultiFeedbackRow row, string userName) =>
            _repository.UpdateAsync(updateId, hearingDate, row, userName);

        public Task<MultiFeedbackListItem?> GetByIdAsync(long updateId) =>
            _repository.GetByIdAsync(updateId);

        public Task<List<MultiFeedbackListItem>> GetListAsync(int pageNo, int pageSize, string? search) =>
            _repository.GetListAsync(pageNo, pageSize, search);

        public Task<MultiFeedbackFetchResult> FetchByDateAsync(DateTime hearingDate, string userName) =>
            _repository.FetchByDateAsync(hearingDate, userName);

        public Task<string?> GetAppellantAsync(string caseNo, long? caseTypeId) =>
            _repository.GetAppellantAsync(caseNo, caseTypeId);
    }
}