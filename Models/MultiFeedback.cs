namespace GCMS.Models
{
    public class MultiFeedback
    {
        public long UpdateId { get; set; }
        public DateTime? HearingDate { get; set; }
        public DateTime? NextHearingDate { get; set; }
        public List<MultiFeedbackRow> Rows { get; set; } = new();
    }

    public class MultiFeedbackRow
    {
        public long? CaseTypeId { get; set; }
        public string? CaseNo { get; set; }
        public string? AppellantName { get; set; }
        public long? PurposeId { get; set; }
    }

    // Action 3 / 4
    public class MultiFeedbackListItem
    {
        public long UpdateId { get; set; }
        public DateTime? HearingDate { get; set; }
        public DateTime? CreatedOn { get; set; }
        public long TotalCount { get; set; }
    }


    public class MultiFeedbackFetchResult
    {
        public long UpdateId { get; set; }
        public string Status { get; set; } = "";
        public List<MultiFeedbackFetchRow> Rows { get; set; } = new();
    }
}
