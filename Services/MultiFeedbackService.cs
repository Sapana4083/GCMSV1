using GCMS.Models;
using GCMS.Repository.Interfaces;
using GCMS.Services.Interfaces;

namespace GCMS.Services
{
    public class MultiFeedbackService(IMultiFeedbackRepository repository) : IMultiFeedbackService
    {
        public Task<List<long>> SaveAsync(MultiFeedback model, string userName) =>
            repository.SaveAsync(model, userName);

        public Task<string> UpdateAsync(long updateId, DateTime? hearingDate, MultiFeedbackRow row, string userName) =>
            repository.UpdateAsync(updateId, hearingDate, row, userName);

        public Task<MultiFeedbackListItem?> GetByIdAsync(long updateId) =>
            repository.GetByIdAsync(updateId);

        public Task<List<MultiFeedbackListItem>> GetListAsync(int pageNo, int pageSize, string? search) =>
            repository.GetListAsync(pageNo, pageSize, search);

        public Task<MultiFeedbackFetchResult> FetchByDateAsync(DateTime hearingDate, string userName) =>
            repository.FetchByDateAsync(hearingDate, userName);

        public Task<string?> GetAppellantAsync(string caseNo, long? caseTypeId) =>
            repository.GetAppellantAsync(caseNo, caseTypeId);
    }
}