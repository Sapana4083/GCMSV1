namespace GCMS.Models;

public class WrongDecision
{
    public long CaseTypeId { get; set; }
    public long CaseRegId { get; set; }          // CASEDTL
    public string? CaseNo { get; set; }
    public string? AppellantName { get; set; }
    public string? RespondentDept { get; set; }
    public string? AdvocateName { get; set; }
    public string? DecisionDate { get; set; }    // dd/MM/yyyy
    public string? DecisionType { get; set; }
}

public class WrongDecisionCaseItem
{
    public long CaseRegId { get; set; }
    public string? CaseNo { get; set; }
}