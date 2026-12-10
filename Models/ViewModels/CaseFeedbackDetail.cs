namespace GCMS.Models.ViewModels
{
    // ACTION 2 — case details
    //public class CaseFeedbackDetail
    //{
    //    public string? ManualCaseNo { get; set; }
    //    public string? CaseSubject { get; set; }
    //    public string? CaseType { get; set; }
    //    public string? AppellantName { get; set; }
    //    public string? AppellantAdvocate { get; set; }
    //    public string? RespondentDepartment { get; set; }
    //    public string? RespondentAdvocate { get; set; }
    //    public long? CasePurposeId { get; set; }
    //    public string? CurrentCasePurpose { get; set; }
    //    public DateTime? HearingDate { get; set; }

    //    // Case Details textarea ke liye
    //    public string ToDetailsText() =>
    //        $"Manual Case No:- {ManualCaseNo}   CASE Subject:- {CaseSubject}   CASE TYPE:- {CaseType} " +
    //        $"Appellant Name:- {AppellantName}   Appellant Advocate:- {AppellantAdvocate}   " +
    //        $"Respondant Department:- {RespondentDepartment}   Respondant Advocate:- {RespondentAdvocate}   " +
    //        $"Current Case Purpose:- {CurrentCasePurpose} " +
    //        $"Hearing Date/Reserve Date:- {HearingDate:dd-MMM-yy}";
    //}
    public class CaseFeedbackDetail
    {
        public string? ManualCaseNo { get; set; }

        public string? CaseSubject { get; set; }

        public string? CaseType { get; set; }

        public string? AppellantName { get; set; }

        public string? AppellantAdvocate { get; set; }

        public string? RespondentDepartment { get; set; }

        public string? RespondentAdvocate { get; set; }

        public long? CasePurposeId { get; set; }

        public string? CurrentCasePurpose { get; set; }

        public DateTime? HearingDate { get; set; }

        public string ToDetailsText()
        {
            return
                $"Manual Case No:- {ManualCaseNo}   " +
                $"CASE Subject:- {CaseSubject}   " +
                $"CASE TYPE:- {CaseType}   " +
                $"Appellant Name:- {AppellantName}   " +
                $"Appellant Advocate:- {AppellantAdvocate}   " +
                $"Respondent Department:- {RespondentDepartment}   " +
                $"Respondent Advocate:- {RespondentAdvocate}   " +
                $"Current Case Purpose:- {CurrentCasePurpose}   " +
                $"Hearing Date/Reserve Date:- {HearingDate:dd-MMM-yy}";
        }
    }

    // ACTION 4 — list
    public class CaseFeedbackListItem
    {
        public long HearingId { get; set; }
        public string? CaseNo { get; set; }
        public string? ParentCaseNo { get; set; }
        public string? CaseType { get; set; }
        public string? CaseDetails { get; set; }
        public string? NewPurposeCode { get; set; }
        public DateTime? NextHearingDate { get; set; }
        public DateTime? StayDate { get; set; }
        public string? StayCheck { get; set; }
        public string? FileName { get; set; }
        public DateTime? CreatedOn { get; set; }
        public long TotalCount { get; set; }
    }
}