namespace GCMS.Models;

public class MultiFeedback
{
    public DateTime? HearingDate { get; set; }
    public List<MultiFeedbackRow> Rows { get; set; } = new();
}

public class MultiFeedbackRow
{
    public long? CaseTypeId { get; set; }
    public string? CaseNo { get; set; }
    public string? AppellantName { get; set; }
    public long? PurposeId { get; set; }
}