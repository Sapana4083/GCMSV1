using GCMS.Data;
using GCMS.Models;
using GCMS.Repository.Interfaces;
using Oracle.ManagedDataAccess.Client;
using Oracle.ManagedDataAccess.Types;
using System.Data;

namespace GCMS.Repository
{
    public class PendingDecisionRepository : IPendingDecisionRepository
    {
        private readonly OracleConnectionFactory _connectionFactory;

        public PendingDecisionRepository(OracleConnectionFactory connectionFactory)
        {
            _connectionFactory = connectionFactory;
        }

        public async Task<List<PendingDecisionCase>> SearchAsync(long caseTypeId, string year, string courtCode)
        {
            var list = new List<PendingDecisionCase>();

            using var conn = (OracleConnection)_connectionFactory.CreateConnection();
            conn.Open();

            using var cmd = new OracleCommand("PROC_RCSAT_CASES_PENDING_DECISION", conn)
            {
                CommandType = CommandType.StoredProcedure,
                BindByName = true
            };
            cmd.Parameters.Add("P_CASETYPE", OracleDbType.Int64).Value = caseTypeId;
            cmd.Parameters.Add("P_YEAR", OracleDbType.Varchar2).Value = year;
            cmd.Parameters.Add("P_COURT_CODE", OracleDbType.Varchar2).Value =
                string.IsNullOrWhiteSpace(courtCode) || courtCode == "0" ? DBNull.Value : courtCode;
            cmd.Parameters.Add("P_CURSOR", OracleDbType.RefCursor).Direction = ParameterDirection.Output;

            try
            {
                using var r = await cmd.ExecuteReaderAsync();
                while (await r.ReadAsync())
                {
                    list.Add(new PendingDecisionCase
                    {
                        CaseRegId = r["TRN_RCSAT_CASEREGID"] is OracleDecimal d ? d.ToInt64() : Convert.ToInt64(r["TRN_RCSAT_CASEREGID"]),
                        CaseNo = r["MCASE_NOO"]?.ToString(),
                        OldCaseNo = r["PRVCASENO"]?.ToString(),
                        CaseType = r["CASE_TYPE"]?.ToString(),
                        CaseSubject = r["SUBJECTENGHI"]?.ToString(),
                        CasePurpose = r["PURPOSEENGHI"]?.ToString(),
                        BenchType = r["BENCH_TYPE"]?.ToString(),
                        HearingDate = r["HEARINGDATE"] == DBNull.Value ? null : Convert.ToDateTime(r["HEARINGDATE"])
                    });
                }
            }
            catch (OracleException ex)
            {
                throw new InvalidOperationException(ex.Message, ex);
            }

            return list;
        }
    }
}