using GCMS.Data;
using GCMS.Models;
using GCMS.Repository.Interfaces;
using Oracle.ManagedDataAccess.Client;
using Oracle.ManagedDataAccess.Types;
using System.Data;

namespace GCMS.Repository
{
    public class MultiFeedbackRepository : IMultiFeedbackRepository
    {
        private const string Proc = "PROC_MUL_UPDATE_CASE_FEEDBACK";
        private readonly OracleConnectionFactory _connectionFactory;

        public MultiFeedbackRepository(OracleConnectionFactory connectionFactory)
        {
            _connectionFactory = connectionFactory;
        }

        // ───────────── ACTION 1 — har row ke liye insert, ek transaction ─────────────
        public async Task<List<long>> SaveAsync(MultiFeedback m, string userName)
        {
            var ids = new List<long>();

            using var conn = Open(userName);
            using var tx = conn.BeginTransaction();

            try
            {
                foreach (var row in m.Rows)
                {
                    using var cmd = BuildCmd(conn, tx, 1, null, m.HearingDate, row, null, 1, 10, out var status);

                    try
                    {
                        await cmd.ExecuteNonQueryAsync();
                    }
                    catch (OracleException ex) when (ex.Number == 1403)
                    {
                        throw new InvalidOperationException(
                            $"Case {row.CaseNo} is not found for the selected hearing date or court.", ex);
                    }

                    ids.Add(ParseUpdateId(status.Value?.ToString()));
                }

                tx.Commit();
                return ids;
            }
            catch (OracleException ex) { tx.Rollback(); throw new InvalidOperationException(ex.Message, ex); }
            catch { tx.Rollback(); throw; }
        }

        // ───────────── ACTION 2 — update ─────────────
        public async Task<string> UpdateAsync(long updateId, DateTime? hearingDate, MultiFeedbackRow row, string userName)
        {
            using var conn = Open(userName);
            using var tx = conn.BeginTransaction();

            try
            {
                using var cmd = BuildCmd(conn, tx, 2, updateId, hearingDate, row, null, 1, 10, out var status);
                await cmd.ExecuteNonQueryAsync();
                tx.Commit();
                return status.Value?.ToString() ?? "";
            }
            catch (OracleException ex) { tx.Rollback(); throw new InvalidOperationException(ex.Message, ex); }
            catch { tx.Rollback(); throw; }
        }

        // ───────────── ACTION 3 — get by id ─────────────
        public async Task<MultiFeedbackListItem?> GetByIdAsync(long updateId)
        {
            using var conn = Open(null);
            using var cmd = BuildCmd(conn, null, 3, updateId, null, new MultiFeedbackRow(), null, 1, 10, out _);

            try
            {
                using var r = await cmd.ExecuteReaderAsync();
                if (!await r.ReadAsync()) return null;

                return new MultiFeedbackListItem
                {
                    UpdateId = ToLong(r["MULTIPLE_FEEDBACK_UPDATEID"]),
                    HearingDate = ToDate(r["HDATE"]),
                    CreatedOn = ToDate(r["CREATEDON"])
                };
            }
            catch (OracleException ex) { throw new InvalidOperationException(ex.Message, ex); }
        }

        // ───────────── ACTION 4 — list (pagination + search) ─────────────
        public async Task<List<MultiFeedbackListItem>> GetListAsync(int pageNo, int pageSize, string? search)
        {
            var list = new List<MultiFeedbackListItem>();

            using var conn = Open(null);
            using var cmd = BuildCmd(conn, null, 4, null, null, new MultiFeedbackRow(),
                string.IsNullOrWhiteSpace(search) ? null : search.Trim(), pageNo, pageSize, out _);

            try
            {
                using var r = await cmd.ExecuteReaderAsync();
                while (await r.ReadAsync())
                {
                    list.Add(new MultiFeedbackListItem
                    {
                        UpdateId = ToLong(r["MULTIPLE_FEEDBACK_UPDATEID"]),
                        HearingDate = ToDate(r["HDATE"]),
                        CreatedOn = ToDate(r["CREATEDON"]),
                        TotalCount = ToLong(r["TOTAL_COUNT"])
                    });
                }
            }
            catch (OracleException ex) { throw new InvalidOperationException(ex.Message, ex); }

            return list;
        }

        // ───────────── ACTION 5 — hearing date ke saare cases save + list ─────────────
        public async Task<MultiFeedbackFetchResult> FetchByDateAsync(DateTime hearingDate, string userName)
        {
            var result = new MultiFeedbackFetchResult();

            using var conn = Open(userName);
            using var tx = conn.BeginTransaction();

            try
            {
                using var cmd = BuildCmd(conn, tx, 5, null, hearingDate, new MultiFeedbackRow(), null, 1, 10, out var status);

                using (var r = await cmd.ExecuteReaderAsync())
                {
                    while (await r.ReadAsync())
                    {
                        result.UpdateId = ToLong(r["MULTIPLE_FEEDBACK_UPDATEID"]);
                        result.Rows.Add(new MultiFeedbackFetchRow
                        {
                            RowNo = (int)ToLong(r["MULTIPLE_FEEDBACK_DETAILSROW"]),
                            CaseType = r["CASETYPE"]?.ToString(),
                            CaseNo = r["CASENO"]?.ToString(),
                            AppellantName = r["APPELLANT_NAME"]?.ToString(),
                            PurposeId = r["NEW_PURPOSEID"] == DBNull.Value ? null : ToLong(r["NEW_PURPOSEID"])
                        });
                    }
                }

                tx.Commit();
                result.Status = status.Value?.ToString() ?? "";
                return result;
            }
            catch (OracleException ex) { tx.Rollback(); throw new InvalidOperationException(ex.Message, ex); }
            catch { tx.Rollback(); throw; }
        }

        // SP me appellant lookup nahi hai, isliye row select hone par yahi query
        public async Task<string?> GetAppellantAsync(string caseNo, long? caseTypeId)
        {
            using var conn = Open(null);
            using var cmd = (OracleCommand)conn.CreateCommand();
            cmd.BindByName = true;
            cmd.CommandText = @"
                SELECT APPELLANT_NAMEE FROM TRN_RCSAT_CASEREG
                WHERE MCASE_NOO = :caseNo
                  AND (:typeId IS NULL OR CASETYPE = :typeId)
                  AND NVL(CANCEL,'F') = 'F'
                  AND ROWNUM = 1";
            cmd.Parameters.Add(new OracleParameter("caseNo", OracleDbType.Varchar2) { Value = caseNo?.Trim() });
            cmd.Parameters.Add(new OracleParameter("typeId", OracleDbType.Int64) { Value = (object?)caseTypeId ?? DBNull.Value });

            var v = await cmd.ExecuteScalarAsync();
            return v == null || v == DBNull.Value ? null : v.ToString();
        }

        // ───────────── Helpers ─────────────

        // conn.ClientId se SP ka CLIENT_IDENTIFIER (CREATEDBY/USERNAME) app user ban jaata hai
        private OracleConnection Open(string? userName)
        {
            var conn = (OracleConnection)_connectionFactory.CreateConnection();
            conn.Open();
            if (!string.IsNullOrWhiteSpace(userName)) conn.ClientId = userName;
            return conn;
        }

        // SP ke saare params (DEFAULT wale bhi bhejte hain)
        private static OracleCommand BuildCmd(
            OracleConnection conn, OracleTransaction? tx, int action, long? updateId,
            DateTime? hdate, MultiFeedbackRow row, string? search, int pageNo, int pageSize,
            out OracleParameter status)
        {
            var cmd = new OracleCommand(Proc, conn)
            {
                CommandType = CommandType.StoredProcedure,
                BindByName = true
            };
            if (tx != null) cmd.Transaction = tx;

            cmd.Parameters.Add("P_ACTION", OracleDbType.Int32).Value = action;
            cmd.Parameters.Add("P_UPDATE_ID", OracleDbType.Int64).Value = (object?)updateId ?? DBNull.Value;
            cmd.Parameters.Add("P_HDATE", OracleDbType.Date).Value = hdate.HasValue ? hdate.Value.Date : DBNull.Value;
            cmd.Parameters.Add("P_CASETYPE", OracleDbType.Varchar2).Value = row.CaseTypeId?.ToString() ?? (object)DBNull.Value;
            cmd.Parameters.Add("P_CASENO", OracleDbType.Varchar2).Value =
                string.IsNullOrWhiteSpace(row.CaseNo) ? DBNull.Value : row.CaseNo.Trim();
            cmd.Parameters.Add("P_APPELLANT_NAME", OracleDbType.Varchar2).Value =
                string.IsNullOrWhiteSpace(row.AppellantName) ? DBNull.Value : row.AppellantName;
            cmd.Parameters.Add("P_PURPOSE", OracleDbType.Int64).Value = (object?)row.PurposeId ?? DBNull.Value;

            status = new OracleParameter("P_STATUS", OracleDbType.Varchar2, 4000) { Direction = ParameterDirection.Output };
            cmd.Parameters.Add(status);

            cmd.Parameters.Add("P_PAGE_NUMBER", OracleDbType.Int32).Value = pageNo;
            cmd.Parameters.Add("P_PAGE_SIZE", OracleDbType.Int32).Value = pageSize;
            cmd.Parameters.Add("P_SEARCH_TEXT", OracleDbType.Varchar2).Value = (object?)search ?? DBNull.Value;
            cmd.Parameters.Add("P_CURSOR", OracleDbType.RefCursor).Direction = ParameterDirection.Output;

            return cmd;
        }

        // "INSERT SUCCESS. UPDATE_ID = 123" -> 123
        private static long ParseUpdateId(string? status)
        {
            if (string.IsNullOrWhiteSpace(status)) return 0;
            var m = System.Text.RegularExpressions.Regex.Match(status, @"UPDATE_ID\s*=\s*(\d+)");
            return m.Success ? long.Parse(m.Groups[1].Value) : 0;
        }

        private static long ToLong(object v) =>
            v == null || v == DBNull.Value ? 0 : v is OracleDecimal d ? d.ToInt64() : Convert.ToInt64(v);

        private static DateTime? ToDate(object v) =>
            v == null || v == DBNull.Value ? null : Convert.ToDateTime(v);
    }
}