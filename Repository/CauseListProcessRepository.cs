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
        private const string Proc = "SP_TRIBUNAL_CAUSELIST_ACTION";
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

            using var cmd = BuildCmd(conn, 1, hearingDate, courtCode, null, null, null, null, out _);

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
        // ACTION 2 — GENERATE (process record insert, trigger cases banata hai)
        // SP COMMIT nahi karta, isliye transaction.
        // ───────────────────────────────────────────────
        public async Task GenerateCauseListAsync(CauseListGenerateViewModel model)
        {
            var conn = (OracleConnection)_context.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open)
                await conn.OpenAsync();

            using var tx = conn.BeginTransaction();

            try
            {
                var typeCode = model.CauseListType?.Trim();

                // P_TYPE = code (R/A), P_TYPEL = text (Regular/Additional)
                var typeText = string.Equals(typeCode, "R", StringComparison.OrdinalIgnoreCase)
                    ? "Regular"
                    : "Additional";

                using var cmd = BuildCmd(conn, 2, model.HearingDate, model.CourtCode,
                                         model.DocDate, typeCode, typeText, model.UserName,
                                         out var message);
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
        // SP parameters (P_RESULT aur P_MESSAGE OUT hain, dono actions me bhejne zaroori)
        // ───────────────────────────────────────────────
        private static OracleCommand BuildCmd(
            OracleConnection conn, int action, DateTime? hearingDate, string? courtCode,
            DateTime? docDate, string? type, string? typeL, string? userName,
            out OracleParameter message)
        {
            var cmd = new OracleCommand(Proc, conn)
            {
                CommandType = CommandType.StoredProcedure,
                BindByName = true
            };

            object Str(string? v) => string.IsNullOrWhiteSpace(v) ? DBNull.Value : v.Trim();

            cmd.Parameters.Add("P_ACTION", OracleDbType.Int32).Value = action;
            cmd.Parameters.Add("P_HEARING_DATE", OracleDbType.Date).Value = hearingDate?.Date ?? (object)DBNull.Value;
            cmd.Parameters.Add("P_CCODE", OracleDbType.Varchar2).Value = Str(courtCode);

            cmd.Parameters.Add("P_RESULT", OracleDbType.RefCursor).Direction = ParameterDirection.Output;

            message = new OracleParameter("P_MESSAGE", OracleDbType.Varchar2, 4000)
            { Direction = ParameterDirection.Output };
            cmd.Parameters.Add(message);

            cmd.Parameters.Add("P_DOCDT", OracleDbType.Date).Value = docDate?.Date ?? (object)DBNull.Value;
            cmd.Parameters.Add("P_TYPE", OracleDbType.Varchar2).Value = Str(typeL);
            cmd.Parameters.Add("P_TYPEL", OracleDbType.Varchar2).Value = Str(type);
            cmd.Parameters.Add("P_USERNAME", OracleDbType.Varchar2).Value = Str(userName);

            return cmd;
        }
    }
}