namespace GCMS.Models;

public class PendingDecisionCase
{
    public long CaseRegId { get; set; }
    public string? CaseNo { get; set; }
    public string? OldCaseNo { get; set; }
    public string? CaseType { get; set; }
    public string? CaseSubject { get; set; }
    public string? CasePurpose { get; set; }
    public string? BenchType { get; set; }
    public DateTime? HearingDate { get; set; }
}