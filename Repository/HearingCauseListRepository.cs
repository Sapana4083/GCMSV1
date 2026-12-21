using GCMS.Data;
using GCMS.Models.ViewModels;
using GCMS.Repository.Interfaces;
using Microsoft.EntityFrameworkCore;
using Oracle.ManagedDataAccess.Client;
using Oracle.ManagedDataAccess.Types;
using System.Data;

namespace GCMS.Repository
{
    public class HearingCauseListRepository : IHearingCauseListRepository
    {
        private const string Proc = "PROC_RCSAT_MULT_HER";

        // SP ka default 'No' hai, isliye Yes/No likhte hain. Y/N chahiye to yaha badlo.
        private const string FlagYes = "Yes";
        private const string FlagNo = "No";

        private readonly ApplicationDbContext _context;

        public HearingCauseListRepository(ApplicationDbContext context)
        {
            _context = context;
        }

        // ============================================================
        // GET ROWS — SP ACTION 4 (all + search), phir C# me exact filter
        // ============================================================
        public async Task<List<HearingCauseListRowViewModel>> GetRowsAsync(
            DateTime hearingDate,
            string benchTypeId,
            string causeListType,
            string courtCode,
            string createdBy)
        {
            var rows = new List<HearingCauseListRowViewModel>();

            var conn = (OracleConnection)_context.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open)
                await conn.OpenAsync();

            using var cmd = BuildCmd(conn, 4, out _, out _);

            // SQL me hi hearing date se rows kam karo (SP: TO_CHAR(HDATE,'DD-MM-YYYY') LIKE %text%)
            cmd.Parameters.Add("P_SEARCH_TEXT", OracleDbType.Varchar2).Value =
                hearingDate.ToString("dd-MM-yyyy");
            cmd.Parameters.Add("P_ROW_CNT", OracleDbType.Int32).Value = 100000;
            cmd.Parameters.Add("P_PAGE_NO", OracleDbType.Int32).Value = 1;
            cmd.Parameters.Add("P_CURSOR", OracleDbType.RefCursor).Direction = ParameterDirection.Output;

            try
            {
                using var reader = await cmd.ExecuteReaderAsync();

                while (await reader.ReadAsync())
                {
                    var headerDate = ToDate(reader["HDATE"]);
                    var bench = reader["BENCH_NO"]?.ToString()?.Trim();
                    var clType = reader["CL_TYPE"]?.ToString()?.Trim();
                    var court = reader["COURT_CODE"]?.ToString()?.Trim();

                    // Exact filter (search text LIKE hai, isliye yaha pakka karte hain)
                    if (headerDate?.Date != hearingDate.Date) continue;
                    if (!string.Equals(bench, benchTypeId?.Trim(), StringComparison.OrdinalIgnoreCase)) continue;
                    if (!ClTypeMatches(clType, causeListType)) continue;
                    if (!string.IsNullOrWhiteSpace(courtCode) && courtCode != "0"
                        && !string.Equals(court, courtCode.Trim(), StringComparison.OrdinalIgnoreCase)) continue;

                    rows.Add(new HearingCauseListRowViewModel
                    {
                        // ── IDs ──
                        CauseListId = ToLong(reader["CAUSE_LISTID"]),
                        TcsatMultHerId = ToLong(reader["TCSAT_MULT_HERID"]),
                        CaseId = ToLong(reader["CASE_REGID"]),

                        // ── Case ──
                        SerialNo = ToInt(reader["CAUSE_LISTROW"]),
                        CaseNumber = reader["CASE_NO"]?.ToString() ?? string.Empty,
                        ParentCaseNumber = reader["LINKED_CASENO"]?.ToString(),
                        Purpose = reader["PURPOSE"]?.ToString(),   // purpose ID (NUMBER)

                        // ── Hearing ──
                        HearingDate = ToDate(reader["H_DATE"]),
                        AppellantName = reader["APPELLANT_NAMEE"]?.ToString(),
                        AdvocateName = reader["ADVOCATE"]?.ToString(),
                        PrivateAdvocateName = reader["ADVOCATE"]?.ToString(),

                        // ── Stay / Reply / Purchase ──
                        StayDate = ToDate(reader["S_DATE"]),
                        ReplyDate = ToDate(reader["R_DATE"]),
                        PurchaseDate = ToDate(reader["CDT"]),
                        IsStay = IsYes(reader["LSSTAY"]),
                        IsReply = IsYes(reader["LSREPLY"]),

                        // ── Multiple hearing (header) ──
                        MultipleHearingDate = headerDate,
                        BenchNumber = bench,
                        ClType = clType,
                        CourtCode = court
                    });
                }
            }
            catch (OracleException ex)
            {
                throw new InvalidOperationException(
                    $"Error while getting hearing cause list: {ex.Message}", ex);
            }

            return rows;
        }

        // ============================================================
        // UPDATE ROW — SP ACTION 2
        // ============================================================
        public async Task SaveRowAsync(
            SaveHearingCauseListRequest request,
            SaveHearingCauseListRowRequest row,
            string courtCode,
            string createdBy)
        {
            if (row.CauseListId == 0)
                throw new InvalidOperationException("Cause List ID is required to update this row.");

            if (row.TcsatMultHerId == 0)
                throw new InvalidOperationException("TCSAT Mult Her ID is required to update this row.");

            var conn = (OracleConnection)_context.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open)
                await conn.OpenAsync();

            using var cmd = BuildCmd(conn, 2, out var herIdParam, out var causeIdParam);

            herIdParam.Value = row.TcsatMultHerId;
            causeIdParam.Value = row.CauseListId;

            // Header values (HDATE/BENCH_NO/CL_TYPE/COURT_CODE) jaan-bujh kar NULL:
            // SP NVL se purani value rakhta hai, warna dropdown ka "R" header me likh jaata.

            cmd.Parameters.Add("P_CREATEDBY", OracleDbType.Varchar2).Value =
                string.IsNullOrWhiteSpace(createdBy) ? DBNull.Value : createdBy;

            cmd.Parameters.Add("P_CASE_REGID", OracleDbType.Decimal).Value =
                row.CaseId == 0 ? DBNull.Value : row.CaseId;

            cmd.Parameters.Add("P_H_DATE", OracleDbType.Date).Value =
                row.HearingDate.HasValue ? row.HearingDate.Value : DBNull.Value;

            cmd.Parameters.Add("P_S_DATE", OracleDbType.Date).Value =
                row.StayDate.HasValue ? row.StayDate.Value : DBNull.Value;

            cmd.Parameters.Add("P_R_DATE", OracleDbType.Date).Value =
                row.ReplyDate.HasValue ? row.ReplyDate.Value : DBNull.Value;

            cmd.Parameters.Add("P_CDT", OracleDbType.Date).Value =
                row.PurchaseDate.HasValue ? row.PurchaseDate.Value : DBNull.Value;

            cmd.Parameters.Add("P_LSSTAY", OracleDbType.Varchar2).Value = row.IsStay ? FlagYes : FlagNo;
            cmd.Parameters.Add("P_LSREPLY", OracleDbType.Varchar2).Value = row.IsReply ? FlagYes : FlagNo;

            // Appellant readonly hai, isliye NULL (SP purani value rakhta hai)
            cmd.Parameters.Add("P_APPELLANT_NAME", OracleDbType.Varchar2).Value = DBNull.Value;

            cmd.Parameters.Add("P_ADVOCATE", OracleDbType.Varchar2).Value =
                string.IsNullOrWhiteSpace(row.PrivateAdvocateName) ? DBNull.Value : row.PrivateAdvocateName;

            cmd.Parameters.Add("P_CURSOR", OracleDbType.RefCursor).Direction = ParameterDirection.Output;

            try
            {
                await cmd.ExecuteNonQueryAsync();   // SP khud COMMIT karta hai
            }
            catch (OracleException ex)
            {
                throw new InvalidOperationException(
                    $"Hearing cause list update failed: {ex.Message}", ex);
            }
        }

        // ============================================================
        // COMMAND — IN OUT ids pehle, baaki sab DEFAULT wale hain
        // ============================================================
        private static OracleCommand BuildCmd(
            OracleConnection conn, int input,
            out OracleParameter herId, out OracleParameter causeId)
        {
            var cmd = new OracleCommand(Proc, conn)
            {
                CommandType = CommandType.StoredProcedure,
                BindByName = true
            };

            cmd.Parameters.Add("P_INPUT", OracleDbType.Int32).Value = input;

            herId = new OracleParameter("P_TCSAT_MULT_HERID", OracleDbType.Decimal)
            { Direction = ParameterDirection.InputOutput, Value = DBNull.Value };
            cmd.Parameters.Add(herId);

            causeId = new OracleParameter("P_CAUSE_LISTID", OracleDbType.Decimal)
            { Direction = ParameterDirection.InputOutput, Value = DBNull.Value };
            cmd.Parameters.Add(causeId);

            return cmd;
        }

        // ============================================================
        // HELPERS
        // ============================================================

        // Dropdown code (R/S/U) ya text (Regular/Supplimentry/Urgent) dono se match
        private static bool ClTypeMatches(string? dbValue, string? selected)
        {
            if (string.IsNullOrWhiteSpace(selected)) return true;

            string Norm(string? v)
            {
                var s = (v ?? "").Trim().ToUpperInvariant();
                return s switch
                {
                    "R" or "REGULAR" => "REGULAR",
                    "S" or "SUPPLIMENTRY" or "SUPPLEMENTARY" or "SUPPLEMENTRY" => "SUPPLIMENTRY",
                    "U" or "URGENT" => "URGENT",
                    _ => s
                };
            }

            return Norm(dbValue) == Norm(selected);
        }

        private static bool IsYes(object value)
        {
            var s = value?.ToString()?.Trim().ToUpperInvariant();
            return s is "Y" or "YES" or "T" or "TRUE" or "1";
        }

        private static long ToLong(object value)
        {
            if (value == null || value == DBNull.Value) return 0;
            return value is OracleDecimal d ? d.ToInt64() : Convert.ToInt64(value);
        }

        private static int ToInt(object value)
        {
            if (value == null || value == DBNull.Value) return 0;
            return value is OracleDecimal d ? d.ToInt32() : Convert.ToInt32(value);
        }

        private static DateTime? ToDate(object value)
        {
            if (value == null || value == DBNull.Value) return null;
            return Convert.ToDateTime(value);
        }
    }
}