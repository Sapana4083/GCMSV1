using GCMS.Data;
using GCMS.Models;
using GCMS.Repository.Interfaces;
using Oracle.ManagedDataAccess.Client;
using Oracle.ManagedDataAccess.Types;
using System.Data;

namespace GCMS.Repository
{
    public class WrongDecisionRepository : IWrongDecisionRepository
    {
        private const string Proc = "PROC_RCSAT_WRONG_CASE_DECISION_MAKE_UNDECIDED";
        private readonly OracleConnectionFactory _connectionFactory;

        public WrongDecisionRepository(OracleConnectionFactory connectionFactory)
        {
            _connectionFactory = connectionFactory;
        }

        // ACTION 4 — case list by case type
        public async Task<List<WrongDecisionCaseItem>> GetDecidedCasesAsync(long caseTypeId, string courtCode)
        {
            var list = new List<WrongDecisionCaseItem>();

            using var conn = (OracleConnection)_connectionFactory.CreateConnection();
            conn.Open();

            var model = new WrongDecision { CaseTypeId = caseTypeId };
            using var cmd = BuildCmd(conn, null, 4, null, model, courtCode, "", out _);

            using var r = await cmd.ExecuteReaderAsync();
            while (await r.ReadAsync())
            {
                list.Add(new WrongDecisionCaseItem
                {
                    CaseRegId = ToLong(r["TRN_RCSAT_CASEREGID"]) ?? 0,
                    CaseNo = r["MCASE_NOO"]?.ToString()
                });
            }
            return list;
        }

        // ACTION 5 — case details
        public async Task<WrongDecision?> GetCaseDetailsAsync(long caseRegId)
        {
            using var conn = (OracleConnection)_connectionFactory.CreateConnection();
            conn.Open();

            var model = new WrongDecision { CaseRegId = caseRegId };
            using var cmd = BuildCmd(conn, null, 5, null, model, "", "", out _);

            using var r = await cmd.ExecuteReaderAsync();
            if (!await r.ReadAsync()) return null;

            return new WrongDecision
            {
                CaseRegId = caseRegId,
                CaseNo = r["MCASE_NOO"]?.ToString(),
                CaseTypeId = ToLong(r["CASETYPE"]) ?? 0,
                AppellantName = r["APPELLANT_NAME"]?.ToString(),
                RespondentDept = r["DEPENGHI"]?.ToString(),
                AdvocateName = r["ADVENGHI"]?.ToString(),
                DecisionDate = r["CASE_DECISION_DATE"] == DBNull.Value
                    ? null : Convert.ToDateTime(r["CASE_DECISION_DATE"]).ToString("dd/MM/yyyy"),
                DecisionType = r["DECISION_TYPE"]?.ToString()
            };
        }

        // Action 1 (record) + Action 3 (decision clear) ek transaction me
        public async Task<string> MakeUndecidedAsync(WrongDecision m, string courtCode, string userName)
        {
            using var conn = (OracleConnection)_connectionFactory.CreateConnection();
            conn.Open();
            using var tx = conn.BeginTransaction();

            try
            {
                using var ins = BuildCmd(conn, tx, 1, null, m, courtCode, userName, out var insStatus);
                await ins.ExecuteNonQueryAsync();

                var newId = ExtractId(insStatus.Value?.ToString());
                if (newId == null)
                    throw new InvalidOperationException("Unable to read generated ID from procedure.");

                using var upd = BuildCmd(conn, tx, 3, newId, m, courtCode, userName, out var updStatus);
                await upd.ExecuteNonQueryAsync();

                tx.Commit();
                return updStatus.Value?.ToString() ?? "UPDATE SUCCESS";
            }
            catch (OracleException ex)
            {
                tx.Rollback();
                throw new InvalidOperationException(ex.Message, ex);
            }
            catch
            {
                tx.Rollback();
                throw;
            }
        }

        private static OracleCommand BuildCmd(OracleConnection conn, OracleTransaction? tx, int action, long? id,
            WrongDecision m, string courtCode, string userName, out OracleParameter status)
        {
            var cmd = new OracleCommand(Proc, conn)
            {
                CommandType = CommandType.StoredProcedure,
                BindByName = true
            };
            if (tx != null) cmd.Transaction = tx;

            void P(string n, OracleDbType t, object? v) =>
                cmd.Parameters.Add(n, t).Value = v ?? DBNull.Value;

            P("P_ACTION", OracleDbType.Int32, action);
            P("P_TRN_RCSAT_UNDECIDEDID", OracleDbType.Int64, id);
            P("P_COURT_CODE", OracleDbType.Varchar2, courtCode);
            P("P_CASETYPE", OracleDbType.Int64, m.CaseTypeId == 0 ? null : m.CaseTypeId);
            P("P_CASEDTL", OracleDbType.Int64, m.CaseRegId == 0 ? null : m.CaseRegId);
            P("P_APPELLANTNAME", OracleDbType.Varchar2, m.AppellantName);
            P("P_RESPONDENTDEPT", OracleDbType.Varchar2, m.RespondentDept);
            P("P_ADVOCATENAME", OracleDbType.Varchar2, m.AdvocateName);
            P("P_EXDECDATE", OracleDbType.Varchar2, m.DecisionDate);
            P("P_DESTYPE", OracleDbType.Varchar2, m.DecisionType);
            P("P_DECDATE", OracleDbType.Date, DateTime.Today);
            P("P_DESTYPEN", OracleDbType.Varchar2, m.DecisionType);
            P("P_USERNAME", OracleDbType.Varchar2, userName);

            status = new OracleParameter("P_STATUS", OracleDbType.Varchar2, 4000) { Direction = ParameterDirection.Output };
            cmd.Parameters.Add(status);
            cmd.Parameters.Add("P_CURSOR", OracleDbType.RefCursor).Direction = ParameterDirection.Output;
            return cmd;
        }

        private static long? ToLong(object v) =>
            v == null || v == DBNull.Value ? null : v is OracleDecimal d ? d.ToInt64() : Convert.ToInt64(v);

        // "INSERT SUCCESS. GENERATED ID = 123" se ID nikalo
        private static long? ExtractId(string? status)
        {
            if (string.IsNullOrWhiteSpace(status)) return null;
            var digits = new string(status.Reverse().TakeWhile(char.IsDigit).Reverse().ToArray());
            return long.TryParse(digits, out var v) ? v : null;
        }
    }
}