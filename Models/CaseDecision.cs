using Microsoft.AspNetCore.Http;

namespace GCMS.Models;

public class CaseDecision
{
    public List<string> MemberNames { get; set; } = new();
    public long CaseTypeId { get; set; }
    public string? CaseTypeName { get; set; }
    public string? CaseNo { get; set; }          // full case no (MCASE_NO)
    public long? CaseRegId { get; set; }
    public string? AppellantName { get; set; }
    public string? OriginalPurpose { get; set; }
    public long? DecisionPurposeId { get; set; }
    public DateTime? DecisionDate { get; set; }
    public string? DecisionContent { get; set; }
    public string? DecisionSummary { get; set; }
    public List<long> MemberIds { get; set; } = new();

    public IFormFile? UploadFile { get; set; }
    public string? FileName { get; set; }
    public string? FilePath { get; set; }
}

public class CaseDecisionInfo
{
    public long CaseRegId { get; set; }
    public long? CaseTypeId { get; set; }
    public string? CaseNo { get; set; }
    public string? AppellantName { get; set; }
    public string? OriginalPurpose { get; set; }
}

public class MemberItem
{
    public long Id { get; set; }
    public string? Name { get; set; }
}