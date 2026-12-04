using GCMS.Data;
using GCMS.Models.ViewModels;
using GCMS.Repository.Interfaces;
using Microsoft.EntityFrameworkCore;
using Oracle.ManagedDataAccess.Client;
using System.Data;

namespace GCMS.Repository
{
    public class CauseListProcessRepository : ICauseListProcessRepository
    {
        private const string Proc = "sp_tribunal_causelist_process";
        private readonly ApplicationDbContext _context;

        public CauseListProcessRepository(ApplicationDbContext context)
        {
            _context = context;
        }

        // ───────────────────────────────────────────────
        // ACTION 1 — GET PROCESS LIST (hearing date + court code)
        // ───────────────────────────────────────────────
        public async Task<List<CauseListProcessRow>> GetGeneratedListAsync(DateTime hearingDate, string courtCode)
        {
            var list = new List<CauseListProcessRow>();

            var conn = (OracleConnection)_context.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open)
                await conn.OpenAsync();

            using var cmd = BuildCmd(conn, 1, null, hearingDate, null, null, courtCode);

            try
            {
                using var reader = await cmd.ExecuteReaderAsync();

                while (await reader.ReadAsync())
                {
                    list.Add(new CauseListProcessRow
                    {
                        CaseNo = reader["CASE_NO"]?.ToString(),
                        AppellantName = reader["APPELLANT_NAME"]?.ToString(),
                        AppellantAdvocate = reader["APPELLANT_ADVOCATE"]?.ToString(),
                        Subject = reader["SUBJECT"]?.ToString(),
                        CaseType = reader["CASETYPE"]?.ToString(),
                        PrivateParty = reader["APNAME"]?.ToString(),
                        HearingDate = reader["HEARING_DATE"] == DBNull.Value ? null : Convert.ToDateTime(reader["HEARING_DATE"]),
                        CauseListDate = reader["CAUSELISTDATE"]?.ToString(),
                        Purpose = reader["PURPOSEENGHI"]?.ToString()
                    });
                }
            }
            catch (OracleException ex)
            {
                throw new InvalidOperationException($"Unable to load cause list: {ex.Message}", ex);
            }

            return list;
        }

        // ───────────────────────────────────────────────
        // ACTION 2 — GENERATE (SP COMMIT nahi karta, isliye transaction)
        // ───────────────────────────────────────────────
        public async Task GenerateCauseListAsync(CauseListGenerateViewModel model)
        {
            var conn = (OracleConnection)_context.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open)
                await conn.OpenAsync();

            using var tx = conn.BeginTransaction();

            try
            {
                using var cmd = BuildCmd(conn, 2, model.DocId, model.HearingDate,
                                         model.CauseListType, model.DocDate, model.CourtCode);
                cmd.Transaction = tx;

                await cmd.ExecuteNonQueryAsync();
                tx.Commit();
            }
            catch (OracleException ex)
            {
                tx.Rollback();
                throw new InvalidOperationException($"Cause list generation failed: {ex.Message}", ex);
            }
            catch
            {
                tx.Rollback();
                throw;
            }
        }

        // ───────────────────────────────────────────────
        // SP parameters (sab bhejna zaroori, DEFAULT nahi hai)
        // ───────────────────────────────────────────────
        private static OracleCommand BuildCmd(
            OracleConnection conn, int action, string? docId, DateTime? hearingDate,
            string? causeListType, DateTime? docDate, string? courtCode)
        {
            var cmd = new OracleCommand(Proc, conn)
            {
                CommandType = CommandType.StoredProcedure,
                BindByName = true
            };

            // "Auto" text hai, SP ise CASEDOCID me daalta hai, isliye NULL bhejo
            var p1 = string.IsNullOrWhiteSpace(docId) || docId.Equals("Auto", StringComparison.OrdinalIgnoreCase)
                ? (object)DBNull.Value
                : docId.Trim();

            cmd.Parameters.Add("p_action", OracleDbType.Int32).Value = action;
            cmd.Parameters.Add("p1", OracleDbType.Varchar2).Value = p1;
            cmd.Parameters.Add("hdate", OracleDbType.Date).Value = hearingDate?.Date ?? (object)DBNull.Value;
            cmd.Parameters.Add("l_type", OracleDbType.Varchar2).Value =
                string.IsNullOrWhiteSpace(causeListType) ? DBNull.Value : causeListType.Trim();
            cmd.Parameters.Add("dcdt", OracleDbType.Date).Value = docDate?.Date ?? (object)DBNull.Value;
            cmd.Parameters.Add("ccode", OracleDbType.Varchar2).Value =
                string.IsNullOrWhiteSpace(courtCode) ? DBNull.Value : courtCode.Trim();
            cmd.Parameters.Add("P_OUTPUT", OracleDbType.RefCursor).Direction = ParameterDirection.Output;

            return cmd;
        }
    }
}