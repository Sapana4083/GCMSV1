namespace GCMS.Models;

public class CaseReopen
{
    public long CaseTypeId { get; set; }
    public long CaseRegId { get; set; }
    public string? AppellantName { get; set; }
    public string? RespondentDept { get; set; }
    public string? AdvocateName { get; set; }
    public DateTime? ExistingDecisionDate { get; set; }
    public string? DecisionType { get; set; }

    public long? ExCaseTypeId { get; set; }
    public string? ExCaseNo { get; set; }
    public string? ExAppellantName { get; set; }
    public string? ExRespondentDept { get; set; }
    public string? ExAdvocateName { get; set; }
    public string? ExDecisionType { get; set; }
}

public class CaseReopenInfo
{
    public long CaseRegId { get; set; }
    public string? AppellantName { get; set; }
    public string? RespondentDept { get; set; }
    public string? AdvocateName { get; set; }
    public DateTime? DecisionDate { get; set; }
    public string? DecisionType { get; set; }
    public long? PurposeId { get; set; }
    public string? PurposeCode { get; set; }
    public DateTime? HearingDate { get; set; }
}

public class CaseReopenItem
{
    public long CaseRegId { get; set; }
    public string? CaseNo { get; set; }
}