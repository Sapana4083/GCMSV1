using GCMS.Data;
using GCMS.Models;
using GCMS.Repository.Interfaces;
using Oracle.ManagedDataAccess.Client;
using Oracle.ManagedDataAccess.Types;
using System.Data;
using System.Text.RegularExpressions;

namespace GCMS.Repository
{
    public class CaseDecisionRepository : ICaseDecisionRepository
    {
        private const string Proc = "PROC_RCSAT_CASE_DECISION";
        private readonly OracleConnectionFactory _connectionFactory;

        public CaseDecisionRepository(OracleConnectionFactory connectionFactory)
        {
            _connectionFactory = connectionFactory;
        }

        
        // ACTION 5 — case registration details by ID
        public async Task<CaseDecisionInfo?> GetCaseInfoAsync(long caseRegId)
        {
            using var conn = (OracleConnection)_connectionFactory.CreateConnection();
            conn.Open();

            using var cmd = new OracleCommand(Proc, conn)
            {
                CommandType = CommandType.StoredProcedure,
                BindByName = true
            };

            cmd.Parameters.Add("P_ACTION", OracleDbType.Int32).Value = 5;

            cmd.Parameters.Add(new OracleParameter("P_TRN_RCSAT_DECISIONID", OracleDbType.Int64)
            { Direction = ParameterDirection.InputOutput, Value = DBNull.Value });

            cmd.Parameters.Add(new OracleParameter("P_STATUS", OracleDbType.Varchar2, 4000)
            { Direction = ParameterDirection.Output });

            cmd.Parameters.Add("P_CURSOR", OracleDbType.RefCursor).Direction = ParameterDirection.Output;

            cmd.Parameters.Add("P_CASE_REG_ID", OracleDbType.Int64).Value = caseRegId;

            try
            {
                using var r = await cmd.ExecuteReaderAsync();
                if (!await r.ReadAsync()) return null;

                return new CaseDecisionInfo
                {
                    CaseRegId = caseRegId,
                    CaseTypeId = r["CASETYPE"] == DBNull.Value ? null : Convert.ToInt64(r["CASETYPE"].ToString()),
                    CaseNo = r["MCASE_NOO"]?.ToString()?.Trim(),
                    AppellantName = r["APPELLANT_NAME"]?.ToString(),
                    OriginalPurpose = r["PURPOSEENGHI"]?.ToString()
                };
            }
            catch (OracleException ex)
            {
                throw new InvalidOperationException(ex.Message, ex);
            }
        }

        // TABLE/COLUMN NAMES apne member master ke hisaab se badlo
        public async Task<List<MemberItem>> GetMembersAsync()
        {
            var list = new List<MemberItem>();

            using var conn = (OracleConnection)_connectionFactory.CreateConnection();
            conn.Open();

            using var cmd = (OracleCommand)conn.CreateCommand();
            cmd.CommandText = @"
                SELECT MEMBER_MASTID, MEMBER_NAME
                FROM MEMBER_MAST
                WHERE NVL(CANCEL,'F') = 'F'
                ORDER BY MEMBER_NAME";

            using var r = await cmd.ExecuteReaderAsync();
            while (await r.ReadAsync())
            {
                list.Add(new MemberItem
                {
                    Id = r["MEMBER_MASTID"] is OracleDecimal d ? d.ToInt64() : Convert.ToInt64(r["MEMBER_MASTID"]),
                    Name = r["MEMBER_NAME"]?.ToString()
                });
            }
            return list;
        }

        // Action 1 (decision + pehla member) + Action 2 (baaki members), ek transaction me
        public async Task<long> SaveAsync(CaseDecision m, string courtCode, string userName)
        {
            using var conn = (OracleConnection)_connectionFactory.CreateConnection();
            conn.Open();
            using var tx = conn.BeginTransaction();

            try
            {
                long decisionId = 0;
                int row = 0;
                var members = m.MemberIds.Count > 0 ? m.MemberIds : new List<long?> { null }.Select(x => 0L).ToList();
                bool hasMembers = m.MemberIds.Count > 0;

                foreach (var memberId in hasMembers ? m.MemberIds : new List<long> { 0 })
                {
                    row++;
                    int action = decisionId == 0 ? 1 : 2;

                    using var cmd = new OracleCommand(Proc, conn)
                    {
                        CommandType = CommandType.StoredProcedure,
                        BindByName = true,
                        Transaction = tx
                    };

                    void P(string n, OracleDbType t, object? v) =>
                        cmd.Parameters.Add(n, t).Value = v ?? DBNull.Value;

                    P("P_ACTION", OracleDbType.Int32, action);

                    var idParam = new OracleParameter("P_TRN_RCSAT_DECISIONID", OracleDbType.Int64)
                    {
                        Direction = ParameterDirection.InputOutput,
                        Value = decisionId == 0 ? DBNull.Value : decisionId
                    };
                    cmd.Parameters.Add(idParam);

                    var status = new OracleParameter("P_STATUS", OracleDbType.Varchar2, 4000)
                    { Direction = ParameterDirection.Output };
                    cmd.Parameters.Add(status);
                    cmd.Parameters.Add("P_CURSOR", OracleDbType.RefCursor).Direction = ParameterDirection.Output;

                    P("P_COURT_CODE", OracleDbType.Varchar2, courtCode);
                    P("P_CASE_NO", OracleDbType.Int64, LeadingNumber(m.CaseNo));
                    P("P_CASETYPE", OracleDbType.Varchar2, m.CaseTypeName);
                    P("P_CASE_REG_ID", OracleDbType.Int64, m.CaseRegId);
                    P("P_APPELLANT", OracleDbType.Varchar2, m.AppellantName);
                    P("P_PURPOSE", OracleDbType.Varchar2, m.OriginalPurpose);
                    P("P_DECISION_DATE", OracleDbType.Date, m.DecisionDate);
                    P("P_DECISION_TYPE", OracleDbType.Int64, m.DecisionPurposeId);
                    P("P_UPLOAD_DOC", OracleDbType.Varchar2, m.FileName);
                    P("P_FILENAMECHK", OracleDbType.Varchar2, m.FileName);
                    P("P_AXPFILE_DEMO", OracleDbType.Varchar2, m.FileName);
                    P("P_AXPFILEPATH_DEMO", OracleDbType.Varchar2, m.FilePath);
                    P("P_MCASE_NO", OracleDbType.Varchar2, m.CaseNo);
                    P("P_USERNAME", OracleDbType.Varchar2, userName);
                    P("P_MEMBER_NAME", OracleDbType.Int64, memberId == 0 ? null : memberId);
                    P("P_MEMBER_ROW", OracleDbType.Int32, row);

                    // Content sirf pehli call me (Action 1)
                    if (action == 1)
                    {
                        var html = m.DecisionContent;
                        P("P_RTF_LETTER_CONTENT", OracleDbType.NClob, html);
                        P("P_RTF_LETTER_PRINTABLE", OracleDbType.NClob, html);
                        P("P_HTML_LETTER_CONTENT", OracleDbType.Varchar2,
                            html != null && html.Length <= 4000 ? html : null);
                        P("P_DECISION_SUMMARY", OracleDbType.Varchar2, m.DecisionSummary);
                    }

                    await cmd.ExecuteNonQueryAsync();

                    if (decisionId == 0 && idParam.Value is OracleDecimal d && !d.IsNull)
                        decisionId = d.ToInt64();
                }

                tx.Commit();
                return decisionId;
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

        // Members: OFFICER_MAST (Action 3 wali hi table)
        public async Task<List<MemberItem>> GetMembersAsync(string courtCode)
        {
            var list = new List<MemberItem>();

            using var conn = (OracleConnection)_connectionFactory.CreateConnection();
            conn.Open();

            using var cmd = (OracleCommand)conn.CreateCommand();
            cmd.BindByName = true;
            cmd.CommandText = @"
        SELECT OFFICER_MASTID, OFFICER_NAME
        FROM OFFICER_MAST
        WHERE INACTIVE = 'F'
          AND COURT_CODE = :courtCode
        ORDER BY OFFICER_NAME";
            cmd.Parameters.Add(new OracleParameter("courtCode", OracleDbType.Varchar2) { Value = courtCode });

            using var r = await cmd.ExecuteReaderAsync();
            while (await r.ReadAsync())
            {
                list.Add(new MemberItem
                {
                    Id = r["OFFICER_MASTID"] is OracleDecimal d ? d.ToInt64() : Convert.ToInt64(r["OFFICER_MASTID"]),
                    Name = r["OFFICER_NAME"]?.ToString()
                });
            }
            return list;
        }

        // ACTION 3 — decision + members + content
        public async Task<CaseDecision?> GetDecisionAsync(long decisionId)
        {
            using var conn = (OracleConnection)_connectionFactory.CreateConnection();
            conn.Open();

            using var cmd = new OracleCommand(Proc, conn)
            {
                CommandType = CommandType.StoredProcedure,
                BindByName = true
            };
            cmd.Parameters.Add("P_ACTION", OracleDbType.Int32).Value = 3;
            cmd.Parameters.Add(new OracleParameter("P_TRN_RCSAT_DECISIONID", OracleDbType.Int64)
            { Direction = ParameterDirection.InputOutput, Value = decisionId });
            cmd.Parameters.Add(new OracleParameter("P_STATUS", OracleDbType.Varchar2, 4000)
            { Direction = ParameterDirection.Output });
            cmd.Parameters.Add("P_CURSOR", OracleDbType.RefCursor).Direction = ParameterDirection.Output;

            CaseDecision? m = null;

            try
            {
                using var r = await cmd.ExecuteReaderAsync();
                while (await r.ReadAsync())
                {
                    m ??= new CaseDecision
                    {
                        CaseNo = r["MCASE_NO"]?.ToString(),
                        CaseTypeName = r["CASETYPE"]?.ToString(),
                        CaseRegId = r["CASEREGID"] == DBNull.Value ? null : Convert.ToInt64(r["CASEREGID"].ToString()),
                        AppellantName = r["APPELLANT_NAME"]?.ToString(),
                        OriginalPurpose = r["PURPOSEENGHI"]?.ToString(),
                        DecisionPurposeId = r["DECISION_TYPE"] == DBNull.Value ? null : Convert.ToInt64(r["DECISION_TYPE"].ToString()),
                        DecisionDate = r["DECISION_DATE"] == DBNull.Value ? null : Convert.ToDateTime(r["DECISION_DATE"]),
                        DecisionContent = r["RTF_LETTER_CONTENT"] == DBNull.Value ? null : r["RTF_LETTER_CONTENT"].ToString(),
                        DecisionSummary = r["DC_RMK"]?.ToString(),
                        FileName = r["AXPFILE_DEMO"]?.ToString(),
                        FilePath = r["AXPFILEPATH_DEMO"]?.ToString()
                    };

                    // MEMBER_NAME yaha OFFICER_NAME (text) hai, ID nahi
                    if (r["TRN_RCSAT_MEMBERID"] != DBNull.Value)
                    {
                        var name = r["MEMBER_NAME"]?.ToString();
                        if (!string.IsNullOrWhiteSpace(name)) m.MemberNames.Add(name);
                    }
                }
            }
            catch (OracleException ex)
            {
                throw new InvalidOperationException(ex.Message, ex);
            }

            return m;
        }

        // "00026/2023" -> 26
        private static long? LeadingNumber(string? caseNo)
        {
            if (string.IsNullOrWhiteSpace(caseNo)) return null;
            var m = Regex.Match(caseNo, @"^\d+");
            return m.Success && long.TryParse(m.Value, out var v) ? v : null;
        }
    }
}