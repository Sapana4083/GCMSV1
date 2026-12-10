using GCMS.Data;
using GCMS.Models.ViewModels;
using GCMS.Repository.Interfaces;
using Oracle.ManagedDataAccess.Client;
using Oracle.ManagedDataAccess.Types;
using System.Data;

namespace GCMS.Repository
{
    public class CaseFeedbackRepository : ICaseFeedbackRepository
    {
        private const string Proc = "PROC_CASE_FEEDBACK";
        private readonly OracleConnectionFactory _connectionFactory;

        public CaseFeedbackRepository(OracleConnectionFactory connectionFactory)
        {
            _connectionFactory = connectionFactory;
        }

        // ───────────────────────────────────────────────
        // ACTION 5 — case no list (case type + search)
        // ───────────────────────────────────────────────
        public async Task<List<CaseFeedbackCaseNoItem>> GetCaseNosAsync(long caseTypeId, string? manualCaseNo, string courtCode)
        {
            var list = new List<CaseFeedbackCaseNoItem>();

            using var conn = (OracleConnection)_connectionFactory.CreateConnection();
            conn.Open();

            using var cmd = BuildCmd(conn, 5, new Args
            {
                CaseType = caseTypeId.ToString(),
                SearchText = string.IsNullOrWhiteSpace(manualCaseNo) ? null : manualCaseNo.Trim()
            });

            try
            {
                using var r = await cmd.ExecuteReaderAsync();
                while (await r.ReadAsync())
                {
                    var caseNo = r["MCASE_NOO"]?.ToString();
                    list.Add(new CaseFeedbackCaseNoItem
                    {
                        Value = caseNo,
                        Text = caseNo,
                        CaseRegId = ToLong(r["TRN_RCSAT_CASEREGID"])
                    });
                }
            }
            catch (OracleException ex)
            {
                throw new InvalidOperationException(ex.Message, ex);
            }

            return list;
        }

        //───────────────────────────────────────────────
        //ACTION 2 — case details by case id
        //───────────────────────────────────────────────
        //public async Task<CaseFeedbackDetail?> GetCaseDetailsAsync(long caseId)
        //{
        //    using var conn = (OracleConnection)_connectionFactory.CreateConnection();
        //    conn.Open();

        //    using var cmd = BuildCmd(conn, 2, new Args { CaseId = caseId });

        //    try
        //    {
        //        using var r = await cmd.ExecuteReaderAsync();
        //        if (!await r.ReadAsync()) return null;

        //        return new CaseFeedbackDetail
        //        {
        //            ManualCaseNo = r["MCASE_NOO"]?.ToString(),
        //            CaseSubject = r["SUBJECTENGHI"]?.ToString(),
        //            CaseType = r["CASE_TYPE"]?.ToString(),
        //            AppellantName = r["APPELLANT_NAMEE"]?.ToString(),
        //            AppellantAdvocate = r["APPADVOCATE_NAME"]?.ToString(),   // SP me alias rename zaroori
        //            RespondentDepartment = r["DEPENGHI"]?.ToString(),
        //            RespondentAdvocate = r["RESPONDENTADVOCATE"]?.ToString(),
        //            CasePurposeId = ToLong(r["CASE_PURPOSE_NAME"]),
        //            CurrentCasePurpose = r["CASEP"]?.ToString(),
        //            HearingDate = r["HEARINGDATE"] == DBNull.Value ? null : Convert.ToDateTime(r["HEARINGDATE"])
        //        };
        //    }
        //    catch (OracleException ex)
        //    {
        //        throw new InvalidOperationException(ex.Message, ex);
        //    }
        //}

        public async Task<CaseFeedbackDetail?> GetCaseDetailsAsync(long caseId)
        {
            using var conn = (OracleConnection)_connectionFactory.CreateConnection();

            await conn.OpenAsync();

            using var cmd = BuildCmd(conn, 2, new Args { CaseId = caseId });

            try
            {
                using var r = await cmd.ExecuteReaderAsync();

                if (!await r.ReadAsync())
                    return null;

                return new CaseFeedbackDetail
                {
                    ManualCaseNo = r["MCASE_NOO"]?.ToString(),

                    CaseSubject = r["SUBJECTENGHI"]?.ToString(),

                    CaseType = r["CASE_TYPE"]?.ToString(),

                    AppellantName = r["APPELLANT_NAMEE"]?.ToString(),

                    AppellantAdvocate = r["APPADVOCATE_NAME"]?.ToString(),

                    RespondentDepartment = r["DEPENGHI"]?.ToString(),

                    RespondentAdvocate = r["RESPONDENTADVOCATE"]?.ToString(),

                    CasePurposeId = r["CASE_PURPOSE_ID"] == DBNull.Value
                        ? null
                        : Convert.ToInt64(r["CASE_PURPOSE_ID"]),

                    CurrentCasePurpose = r["CASEP"]?.ToString(),

                    HearingDate = r["HEARINGDATE"] == DBNull.Value
                        ? null
                        : Convert.ToDateTime(r["HEARINGDATE"])
                };
            }
            catch (OracleException ex)
            {
                throw new InvalidOperationException(
                    $"Error fetching case details: {ex.Message}", ex);
            }
        }
        // ───────────────────────────────────────────────
        // ACTION 1 — insert (SP khud COMMIT karta hai)
        // ───────────────────────────────────────────────
        public async Task SaveAsync(CaseFeedbackViewModel model, string createdBy)
        {
            using var conn = (OracleConnection)_connectionFactory.CreateConnection();
            conn.Open();

            using var cmd = BuildCmd(conn, 1, FromModel(model, createdBy));

            try
            {
                await cmd.ExecuteNonQueryAsync();
            }
            catch (OracleException ex)
            {
                throw new InvalidOperationException($"Case feedback save failed: {ex.Message}", ex);
            }
        }

        // ───────────────────────────────────────────────
        // ACTION 3 — update latest feedback of case (SP COMMIT karta hai)
        // ───────────────────────────────────────────────
        public async Task UpdateAsync(CaseFeedbackViewModel model, string createdBy)
        {
            using var conn = (OracleConnection)_connectionFactory.CreateConnection();
            conn.Open();

            using var cmd = BuildCmd(conn, 3, FromModel(model, createdBy));

            try
            {
                await cmd.ExecuteNonQueryAsync();
            }
            catch (OracleException ex)
            {
                throw new InvalidOperationException($"Case feedback update failed: {ex.Message}", ex);
            }
        }

        // ───────────────────────────────────────────────
        // ACTION 4 — list with pagination + search
        // ───────────────────────────────────────────────
        public async Task<List<CaseFeedbackListItem>> GetListAsync(int pageNo, int pageSize, string? searchText)
        {
            var list = new List<CaseFeedbackListItem>();

            using var conn = (OracleConnection)_connectionFactory.CreateConnection();
            conn.Open();

            using var cmd = BuildCmd(conn, 4, new Args
            {
                PageNumber = pageNo,
                PageSize = pageSize,
                SearchText = string.IsNullOrWhiteSpace(searchText) ? null : searchText.Trim()
            });

            try
            {
                using var r = await cmd.ExecuteReaderAsync();
                while (await r.ReadAsync())
                {
                    list.Add(new CaseFeedbackListItem
                    {
                        HearingId = ToLong(r["TRN_RCSAT_HEARINGID"]) ?? 0,
                        CaseNo = r["CASE_NO"]?.ToString(),
                        ParentCaseNo = r["PARENT_CASENO"]?.ToString(),
                        CaseType = r["CASETYPE"]?.ToString(),
                        CaseDetails = r["CASEPENGHI"]?.ToString(),
                        NewPurposeCode = r["NEW_PURPOSE_CODE"]?.ToString(),
                        NextHearingDate = r["NEXT_HEAR_DATE"] == DBNull.Value ? null : Convert.ToDateTime(r["NEXT_HEAR_DATE"]),
                        StayDate = r["STAY_DATE"] == DBNull.Value ? null : Convert.ToDateTime(r["STAY_DATE"]),
                        StayCheck = r["STYCHK"]?.ToString(),
                        FileName = r["AXPFILE_DEMO"]?.ToString(),
                        CreatedOn = r["CREATEDON"] == DBNull.Value ? null : Convert.ToDateTime(r["CREATEDON"]),
                        TotalCount = ToLong(r["TOTAL_COUNT"]) ?? 0
                    });
                }
            }
            catch (OracleException ex)
            {
                throw new InvalidOperationException(ex.Message, ex);
            }

            return list;
        }

        // ───────────────────────────────────────────────
        // Helpers
        // ───────────────────────────────────────────────
        private sealed class Args
        {
            public long? CaseId;
            public string? CaseNo;
            public string? CaseType;
            public DateTime? StayDate;
            public string? CaseDetails;
            public string? Remark;
            public long? RevisePurpose;
            public string? NewPurposeCode;
            public DateTime? NextHearDate;
            public string? CreatedBy;
            public string StayCheck = "F";
            public string? FileName;
            public string? FilePath;
            public int PageNumber = 1;
            public int PageSize = 10;
            public string? SearchText;
        }

        private static Args FromModel(CaseFeedbackViewModel m, string createdBy) => new()
        {
            CaseId = m.CaseRegId,
            CaseNo = m.CaseNo,
            CaseType = m.CaseTypeId?.ToString(),
            StayDate = m.StayCheck ? m.StayDate : null,
            CaseDetails = m.CaseDetails,
            Remark = m.Remark,
            RevisePurpose = m.ReviseCasePurposeId,
            NewPurposeCode = m.ReviseCasePurposeId?.ToString(),
            NextHearDate = m.NextHearingDate,
            CreatedBy = createdBy,
            StayCheck = m.StayCheck ? "T" : "F",
            FileName = string.IsNullOrWhiteSpace(m.SavedFileName) ? null : m.SavedFileName,
            FilePath = string.IsNullOrWhiteSpace(m.SavedFilePath) ? null : m.SavedFilePath
        };

        // SP ke saare parameters ek jagah (bina default wale bhi bhejne padte hain)
        private static OracleCommand BuildCmd(OracleConnection conn, int input, Args a)
        {
            var cmd = new OracleCommand(Proc, conn)
            {
                CommandType = CommandType.StoredProcedure,
                BindByName = true
            };

            void P(string n, OracleDbType t, object? v) =>
                cmd.Parameters.Add(n, t).Value = v ?? DBNull.Value;

            P("P_INPUT", OracleDbType.Int32, input);
            P("P_CASE_ID", OracleDbType.Int64, a.CaseId);
            P("P_CASE_NO", OracleDbType.Varchar2, a.CaseNo);
            P("P_CASE_TYPE", OracleDbType.Varchar2, a.CaseType);
            P("P_STAY_DATE", OracleDbType.Date, a.StayDate);
            P("P_CASE_DETAILS", OracleDbType.Varchar2, a.CaseDetails);
            P("P_REMARK", OracleDbType.NClob, a.Remark);
            P("P_REVISE_CASE_PURPOSE", OracleDbType.Int64, a.RevisePurpose);
            P("P_NEW_PURPOSE_CODE", OracleDbType.Varchar2, a.NewPurposeCode);
            P("P_NEXT_HEAR_DATE", OracleDbType.Date, a.NextHearDate);
            P("P_CREATEDBY", OracleDbType.Varchar2, a.CreatedBy);
            P("P_STAY_CHECK", OracleDbType.Varchar2, a.StayCheck);
            P("P_FILE_NAME", OracleDbType.Varchar2, a.FileName);
            P("P_FILE_PATH", OracleDbType.Varchar2, a.FilePath);
            P("P_PAGE_NUMBER", OracleDbType.Int32, a.PageNumber);
            P("P_PAGE_SIZE", OracleDbType.Int32, a.PageSize);
            P("P_SEARCH_TEXT", OracleDbType.Varchar2, a.SearchText);

            cmd.Parameters.Add("P_CURSOR", OracleDbType.RefCursor).Direction = ParameterDirection.Output;

            return cmd;
        }

        private static long? ToLong(object v) =>
            v == null || v == DBNull.Value ? null : v is OracleDecimal d ? d.ToInt64() : Convert.ToInt64(v);
    }
}