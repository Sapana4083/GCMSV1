using GCMS.Data;
using GCMS.Models;
using GCMS.Repository.Interfaces;
using Oracle.ManagedDataAccess.Client;
using Oracle.ManagedDataAccess.Types;
using System.Data;

namespace GCMS.Repository
{
    public class CaseReopenRepository : ICaseReopenRepository
    {
        private const string Proc = "PROC_RCSAT_CASE_REOPEN";
        private readonly OracleConnectionFactory _connectionFactory;

        public CaseReopenRepository(OracleConnectionFactory connectionFactory)
        {
            _connectionFactory = connectionFactory;
        }

        // SP me lookup nahi hai, direct query
        public async Task<List<CaseReopenItem>> GetCasesAsync(long caseTypeId, bool decidedOnly)
        {
            var list = new List<CaseReopenItem>();

            using var conn = (OracleConnection)_connectionFactory.CreateConnection();
            conn.Open();

            using var cmd = (OracleCommand)conn.CreateCommand();
            cmd.BindByName = true;
            cmd.CommandText = @"
                SELECT TRN_RCSAT_CASEREGID, MCASE_NOO
                FROM TRN_RCSAT_CASEREG
                WHERE CASETYPE = :caseType
                  AND NVL(CANCEL,'F') = 'F'"
                + (decidedOnly ? " AND DECISION_TYPE IS NOT NULL" : "")
                + " ORDER BY MCASE_NOO";
            cmd.Parameters.Add(new OracleParameter("caseType", OracleDbType.Int64) { Value = caseTypeId });

            using var r = await cmd.ExecuteReaderAsync();
            while (await r.ReadAsync())
            {
                list.Add(new CaseReopenItem
                {
                    CaseRegId = ToLong(r["TRN_RCSAT_CASEREGID"]) ?? 0,
                    CaseNo = r["MCASE_NOO"]?.ToString()
                });
            }
            return list;
        }

        public async Task<CaseReopenInfo?> GetCaseInfoAsync(long caseRegId)
        {
            using var conn = (OracleConnection)_connectionFactory.CreateConnection();
            conn.Open();

            using var cmd = (OracleCommand)conn.CreateCommand();
            cmd.BindByName = true;
            cmd.CommandText = @"
                SELECT * FROM (
                    SELECT C.TRN_RCSAT_CASEREGID, A.APPELLANT_NAME, D.DEPENGHI, AD.ADVENGHI,
                           C.CASE_DECISION_DATE, C.DECISION_TYPE,
                           C.CASE_PURPOSE_NAME, C.CASE_PURPOSE_CODE, C.HEARINGDATE
                    FROM TRN_RCSAT_CASEREG C
                    LEFT JOIN TRN_RCSAT_APPELLANT A ON A.TRN_RCSAT_CASEREGID = C.TRN_RCSAT_CASEREGID
                    LEFT JOIN TRN_RCSAT_RESPONDENT R ON R.TRN_RCSAT_CASEREGID = C.TRN_RCSAT_CASEREGID
                    LEFT JOIN CM_RCSAT_DEPT D ON D.CM_RCSAT_DEPTID = R.RESPONDENT_DEPARTMENT
                    LEFT JOIN MAST_RCSAT_ADVOCATE AD ON AD.MAST_RCSAT_ADVOCATEID = A.APP_ADVOCATE
                    WHERE C.TRN_RCSAT_CASEREGID = :id
                ) WHERE ROWNUM = 1";
            cmd.Parameters.Add(new OracleParameter("id", OracleDbType.Int64) { Value = caseRegId });

            using var r = await cmd.ExecuteReaderAsync();
            if (!await r.ReadAsync()) return null;

            return new CaseReopenInfo
            {
                CaseRegId = caseRegId,
                AppellantName = r["APPELLANT_NAME"]?.ToString(),
                RespondentDept = r["DEPENGHI"]?.ToString(),
                AdvocateName = r["ADVENGHI"]?.ToString(),
                DecisionDate = r["CASE_DECISION_DATE"] == DBNull.Value ? null : Convert.ToDateTime(r["CASE_DECISION_DATE"]),
                DecisionType = r["DECISION_TYPE"]?.ToString(),
                PurposeId = ToLong(r["CASE_PURPOSE_NAME"]),
                PurposeCode = r["CASE_PURPOSE_CODE"]?.ToString(),
                HearingDate = r["HEARINGDATE"] == DBNull.Value ? null : Convert.ToDateTime(r["HEARINGDATE"])
            };
        }

        // Action 1 (record) phir Action 3 (decision clear). SP khud commit karta hai.
        public async Task<string> SaveAsync(CaseReopen m, string courtCode, string userName)
        {
            var info = await GetCaseInfoAsync(m.CaseRegId)
                ?? throw new InvalidOperationException("Case not found.");

            using var conn = (OracleConnection)_connectionFactory.CreateConnection();
            conn.Open();

            try
            {
                // ACTION 1
                using var ins = BuildCmd(conn, 1, null);
                void P(OracleCommand c, string n, OracleDbType t, object? v) =>
                    c.Parameters.Add(n, t).Value = v ?? DBNull.Value;

                P(ins, "P_COURT_CODE", OracleDbType.Varchar2, courtCode);
                P(ins, "P_CASETYPE", OracleDbType.Int64, m.CaseTypeId);
                P(ins, "P_CASEDTL", OracleDbType.Int64, m.CaseRegId);
                P(ins, "P_APPELLANTNAME", OracleDbType.Varchar2, m.AppellantName);
                P(ins, "P_RESPONDENTDEPT", OracleDbType.Varchar2, m.RespondentDept);
                P(ins, "P_ADVOCATENAME", OracleDbType.Varchar2, m.AdvocateName);
                P(ins, "P_EXDECDATE", OracleDbType.Date, m.ExistingDecisionDate);
                P(ins, "P_DESTYPE", OracleDbType.Varchar2, m.DecisionType);
                P(ins, "P_EXCASETYPE", OracleDbType.Int64, m.ExCaseTypeId);
                P(ins, "P_EXCASENUMBER", OracleDbType.Varchar2, m.ExCaseNo);
                P(ins, "P_EXAPLNAME", OracleDbType.Varchar2, m.ExAppellantName);
                P(ins, "P_EXERESNAME", OracleDbType.Varchar2, m.ExRespondentDept);
                P(ins, "P_EXEADNAME", OracleDbType.Varchar2, m.ExAdvocateName);
                P(ins, "P_EXDECTPYE", OracleDbType.Varchar2, m.ExDecisionType);
                P(ins, "P_CREATEDBY", OracleDbType.Varchar2, userName);

                await ins.ExecuteNonQueryAsync();
                var detailId = ins.Parameters["P_TRN_RCSAT_CASEDETAILID"].Value is OracleDecimal d && !d.IsNull
                    ? d.ToInt64() : 0;

                // ACTION 3 — decision clear (purpose/hearing date wahi rakhte hain)
                using var upd = BuildCmd(conn, 3, detailId == 0 ? null : detailId);
                P(upd, "P_TRN_RCSAT_CASEREGID", OracleDbType.Int64, m.CaseRegId);
                P(upd, "P_CASE_PURPOSE_NAME", OracleDbType.Int64, info.PurposeId);
                P(upd, "P_CASE_PURPOSE_CODE", OracleDbType.Varchar2, info.PurposeCode);
                P(upd, "P_CASE_DECISION_DATE", OracleDbType.Date, null);
                P(upd, "P_DECISION_TYPE", OracleDbType.Int64, null);
                P(upd, "P_HEARINGDATE", OracleDbType.Date, info.HearingDate);

                await upd.ExecuteNonQueryAsync();

                return "Case re-opened successfully.";
            }
            catch (OracleException ex)
            {
                throw new InvalidOperationException(ex.Message, ex);
            }
        }

        private static OracleCommand BuildCmd(OracleConnection conn, int action, long? detailId)
        {
            var cmd = new OracleCommand(Proc, conn)
            {
                CommandType = CommandType.StoredProcedure,
                BindByName = true
            };
            cmd.Parameters.Add("P_ACTION", OracleDbType.Int32).Value = action;
            cmd.Parameters.Add(new OracleParameter("P_TRN_RCSAT_CASEDETAILID", OracleDbType.Int64)
            {
                Direction = ParameterDirection.InputOutput,
                Value = detailId.HasValue ? detailId.Value : DBNull.Value
            });
            cmd.Parameters.Add("P_CURSOR", OracleDbType.RefCursor).Direction = ParameterDirection.Output;
            return cmd;
        }

        private static long? ToLong(object v) =>
            v == null || v == DBNull.Value ? null : v is OracleDecimal d ? d.ToInt64() : Convert.ToInt64(v);
    }
}