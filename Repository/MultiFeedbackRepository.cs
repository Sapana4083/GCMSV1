using GCMS.Data;
using GCMS.Models;
using GCMS.Repository.Interfaces;
using Oracle.ManagedDataAccess.Client;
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

        // Pehli row = Action 1 (parent + child), baaki = Action 3 (child only, SP me add karna hai)
        public async Task<long> SaveAsync(MultiFeedback m)
        {
            using var conn = (OracleConnection)_connectionFactory.CreateConnection();
            conn.Open();
            using var tx = conn.BeginTransaction();

            long updateId = 0;
            try
            {
                foreach (var row in m.Rows)
                {
                    int action = updateId == 0 ? 1 : 3;

                    using var cmd = new OracleCommand(Proc, conn)
                    {
                        CommandType = CommandType.StoredProcedure,
                        BindByName = true,
                        Transaction = tx
                    };

                    void P(string n, OracleDbType t, object? v) =>
                        cmd.Parameters.Add(n, t).Value = v ?? DBNull.Value;

                    P("P_ACTION", OracleDbType.Int32, action);
                    P("P_UPDATE_ID", OracleDbType.Int64, updateId == 0 ? null : updateId);
                    P("P_HDATE", OracleDbType.Date, m.HearingDate);
                    P("P_CASETYPE", OracleDbType.Varchar2, row.CaseTypeId?.ToString());
                    P("P_CASENO", OracleDbType.Varchar2, row.CaseNo);
                    P("P_APPELLANT_NAME", OracleDbType.Varchar2, row.AppellantName);
                    P("P_PURPOSE", OracleDbType.Int64, row.PurposeId);

                    var status = new OracleParameter("P_STATUS", OracleDbType.Varchar2, 4000)
                    { Direction = ParameterDirection.Output };
                    cmd.Parameters.Add(status);

                    await cmd.ExecuteNonQueryAsync();

                    if (updateId == 0)
                    {
                        var s = status.Value?.ToString() ?? "";
                        var digits = new string(s.Reverse().TakeWhile(char.IsDigit).Reverse().ToArray());
                        if (!long.TryParse(digits, out updateId))
                            throw new InvalidOperationException("Unable to read UPDATE_ID from procedure.");
                    }
                }

                tx.Commit();
                return updateId;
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

        // SP me lookup nahi hai, direct query
        public async Task<string?> GetAppellantAsync(string caseNo, long? caseTypeId)
        {
            using var conn = (OracleConnection)_connectionFactory.CreateConnection();
            conn.Open();

            using var cmd = (OracleCommand)conn.CreateCommand();
            cmd.BindByName = true;
            cmd.CommandText = @"
                SELECT * FROM (
                    SELECT A.APPELLANT_NAME
                    FROM TRN_RCSAT_CASEREG C
                    LEFT JOIN TRN_RCSAT_APPELLANT A ON A.TRN_RCSAT_CASEREGID = C.TRN_RCSAT_CASEREGID
                    WHERE TRIM(C.MCASE_NOO) = :caseNo
                      AND NVL(C.CANCEL,'F') = 'F'
                      AND (:caseType IS NULL OR C.CASETYPE = :caseType)
                ) WHERE ROWNUM = 1";
            cmd.Parameters.Add(new OracleParameter("caseNo", OracleDbType.Varchar2) { Value = caseNo.Trim() });
            cmd.Parameters.Add(new OracleParameter("caseType", OracleDbType.Int64)
            { Value = caseTypeId.HasValue ? caseTypeId.Value : DBNull.Value });

            var res = await cmd.ExecuteScalarAsync();
            return res == null || res == DBNull.Value ? null : res.ToString();
        }
    }
}