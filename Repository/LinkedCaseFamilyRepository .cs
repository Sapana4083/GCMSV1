using GCMS.Data;
using GCMS.Models;
using GCMS.Repository.Interfaces;
using Oracle.ManagedDataAccess.Client;
using Oracle.ManagedDataAccess.Types;
using System.Data;

namespace GCMS.Repository
{
    public class LinkedCaseFamilyRepository : ILinkedCaseFamilyRepository
    {
        private const string Proc = "PROC_TRN_RCSAT_CONNECTED_CASEUPDATE";
        private readonly OracleConnectionFactory _connectionFactory;

        public LinkedCaseFamilyRepository(OracleConnectionFactory connectionFactory)
        {
            _connectionFactory = connectionFactory;
        }

        // ACTION 7 — linked child case details
        public async Task<List<LinkedCaseFamilyViewModel>> GetCaseFamilyAsync(
            string linkCase, string parentCaseNo, string courtCode)
        {
            var list = new List<LinkedCaseFamilyViewModel>();

            using var conn = (OracleConnection)_connectionFactory.CreateConnection();
            conn.Open();

            using var cmd = new OracleCommand(Proc, conn)
            {
                CommandType = CommandType.StoredProcedure,
                BindByName = true
            };

            cmd.Parameters.Add("P_ACTION", OracleDbType.Int32).Value = 7;

            // IN OUT params (default nahi hai, isliye bhejna zaroori)
            cmd.Parameters.Add(new OracleParameter("P_TRN_RCSAT_CASEUPDATEID", OracleDbType.Int64)
            { Direction = ParameterDirection.InputOutput, Value = DBNull.Value });
            cmd.Parameters.Add(new OracleParameter("P_TRN_RCSAT_LINKEDCASESID", OracleDbType.Int64)
            { Direction = ParameterDirection.InputOutput, Value = DBNull.Value });

            cmd.Parameters.Add("P_LINK_CASE", OracleDbType.Varchar2).Value =
                string.IsNullOrWhiteSpace(linkCase) ? DBNull.Value : linkCase.Trim();
            cmd.Parameters.Add("P_LINKCASENO", OracleDbType.Varchar2).Value =
                string.IsNullOrWhiteSpace(parentCaseNo) ? DBNull.Value : parentCaseNo.Trim();
            cmd.Parameters.Add("P_COURT_CODE", OracleDbType.Varchar2).Value =
                string.IsNullOrWhiteSpace(courtCode) ? DBNull.Value : courtCode.Trim();

            cmd.Parameters.Add("P_CURSOR", OracleDbType.RefCursor).Direction = ParameterDirection.Output;

            try
            {
                using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    list.Add(new LinkedCaseFamilyViewModel
                    {
                        TRN_RCSAT_CASEREGID = reader["TRN_RCSAT_CASEREGID"]?.ToString(),
                        CourtCode = reader["COURT_CODE"]?.ToString(),
                        CaseType = reader["CASETYPE"]?.ToString(),
                        ChildCase = reader["CASE_NO"]?.ToString(),
                        ParentCaseNo = reader["PARENTCASENO"]?.ToString(),
                        AppellantName = reader["APP_NAME"]?.ToString(),
                        RespondentName = reader["RESP_NAME"]?.ToString(),
                        InstitutionDate = reader["INST_DATE"] != DBNull.Value
                            ? Convert.ToDateTime(reader["INST_DATE"]) : (DateTime?)null,
                        HearingDate = reader["HDATE"] != DBNull.Value
                            ? Convert.ToDateTime(reader["HDATE"]) : (DateTime?)null,
                        LinkCaseNo = reader["LINKED_CASE_NO"]?.ToString(),
                        District = reader["DISTRICT"]?.ToString(),
                        PurposeName = reader["PURPOSE_NAME"]?.ToString(),
                        PurposeId = reader["PURPOSEID"] != DBNull.Value
                            ? reader["PURPOSEID"].ToString() : "0"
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