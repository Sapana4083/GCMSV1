using GCMS.Models.ViewModels;

namespace GCMS.Repository.Interfaces
{
    public interface ICauseListProcessRepository
    {
        // ACTION 1 — process list
        Task<List<CauseListProcessRow>> GetGeneratedListAsync(DateTime hearingDate, string courtCode);

        // ACTION 2 — generate
        Task GenerateCauseListAsync(CauseListGenerateViewModel model);
    }
}