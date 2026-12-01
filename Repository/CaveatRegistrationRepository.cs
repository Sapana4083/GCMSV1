using GCMS.Data;
using GCMS.Models;
using GCMS.Repository.Interfaces;
using Oracle.ManagedDataAccess.Client;
using Oracle.ManagedDataAccess.Types;
using System.Data;

namespace GCMS.Repository
{
    public class CaveatRegistrationRepository : ICaveatRegistrationRepository
    {
        private const string Proc = "PROC_CAVEAT_REGISTRATION";
        private readonly OracleConnectionFactory _connectionFactory;

        public CaveatRegistrationRepository(OracleConnectionFactory connectionFactory)
        {
            _connectionFactory = connectionFactory;
        }

        // ACTION 2
        public async Task<CaveatRegistration?> GetByNumberAsync(string manualNumber)
        {
            using var conn = (OracleConnection)_connectionFactory.CreateConnection();
            conn.Open();

            using var cmd = BuildCmd(conn, null, 2, new CaveatRegistration { ManualCaveatNumber = manualNumber }, out _, out _);

            try
            {
                using var r = await cmd.ExecuteReaderAsync();
                if (!await r.ReadAsync()) return null;

                return new CaveatRegistration
                {
                    CaveatRegId = ToLong(r["RCSAT_CAVEAT_REGID"]) ?? 0,
                    ManualCaveatNumber = r["MANUAL_CAVEAT_NUMBER"]?.ToString(),
                    ReceivingDate = r["CAVEAT_REC_DATE"] == DBNull.Value ? null : Convert.ToDateTime(r["CAVEAT_REC_DATE"]),
                    CaveatType = r["CAVEAT_TYPE"]?.ToString(),
                    AdvocateId = ToLong(r["CAVEAT_ADV_NAME"]),
                    ImpugnedOrderDate = r["IMPUGNED_ORD_DATE"] == DBNull.Value ? null : Convert.ToDateTime(r["IMPUGNED_ORD_DATE"]),
                    IssuerDeptId = ToLong(r["IMP_ORD_ISS_DEP"]),
                    EmployeeName = r["EMP_NAME"]?.ToString(),
                    DesignationId = ToLong(r["EMP_DESG"])
                };
            }
            catch (OracleException ex)
            {
                throw new InvalidOperationException(ex.Message, ex);
            }
        }

        // ACTION 1 (transaction + commit)
        public async Task<long> SaveAsync(CaveatRegistration m)
        {
            using var conn = (OracleConnection)_connectionFactory.CreateConnection();
            conn.Open();
            using var tx = conn.BeginTransaction();

            try
            {
                using var cmd = BuildCmd(conn, tx, 1, m, out var idParam, out _);
                await cmd.ExecuteNonQueryAsync();
                tx.Commit();

                return idParam.Value is OracleDecimal d && !d.IsNull ? d.ToInt64() : 0;
            }
            catch (OracleException ex)
            {
                tx.Rollback();
                throw new InvalidOperationException(ex.Message, ex);
            }
        }

        // ---------- Dropdown lookups (table/column names adjust karo) ----------
        public Task<List<CaveatLookupItem>> GetAdvocatesAsync() =>
            GetLookupAsync("SELECT MAST_RCSAT_ADVOCATEID, ADVENGHI FROM MAST_RCSAT_ADVOCATE WHERE NVL(CANCEL,'F') = 'F' ORDER BY ADVENGHI");

        public Task<List<CaveatLookupItem>> GetDepartmentsAsync() =>
            GetLookupAsync("SELECT CM_RCSAT_DEPTID, DEPENGHI FROM CM_RCSAT_DEPT WHERE NVL(CANCEL,'F') = 'F' ORDER BY DEPENGHI");

        // ASSUMED table/columns
        public Task<List<CaveatLookupItem>> GetDesignationsAsync() =>
            GetLookupAsync("SELECT DESIGNATION_MASTID, DESIGNATION_NAME FROM DESIGNATION_MAST WHERE NVL(CANCEL,'F') = 'F' ORDER BY DESIGNATION_NAME");

        private async Task<List<CaveatLookupItem>> GetLookupAsync(string sql)
        {
            var list = new List<CaveatLookupItem>();

            using var conn = (OracleConnection)_connectionFactory.CreateConnection();
            conn.Open();

            using var cmd = (OracleCommand)conn.CreateCommand();
            cmd.CommandText = sql;

            using var r = await cmd.ExecuteReaderAsync();
            while (await r.ReadAsync())
            {
                list.Add(new CaveatLookupItem
                {
                    Id = r[0] is OracleDecimal d ? d.ToInt64() : Convert.ToInt64(r[0]),
                    Name = r[1]?.ToString()
                });
            }
            return list;
        }

        private static OracleCommand BuildCmd(OracleConnection conn, OracleTransaction? tx, int action,
            CaveatRegistration m, out OracleParameter idParam, out OracleParameter status)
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

            idParam = new OracleParameter("P_RCSAT_CAVEAT_REGID", OracleDbType.Int64)
            { Direction = ParameterDirection.InputOutput, Value = DBNull.Value };
            cmd.Parameters.Add(idParam);

            P("P_MANUAL_CAVEAT_NUMBER", OracleDbType.Varchar2, m.ManualCaveatNumber);
            P("P_CAVEAT_REC_DATE", OracleDbType.Date, m.ReceivingDate);
            P("P_CAVEAT_TYPE", OracleDbType.Varchar2, m.CaveatType);
            P("P_CAVEAT_ADV_NAME", OracleDbType.Int64, m.AdvocateId);
            P("P_IMPUGNED_ORD_DATE", OracleDbType.Date, m.ImpugnedOrderDate);
            P("P_IMP_ORD_ISS_DEP", OracleDbType.Int64, m.IssuerDeptId);
            P("P_EMP_NAME", OracleDbType.Varchar2, m.EmployeeName);
            P("P_EMP_DESG", OracleDbType.Int64, m.DesignationId);

            status = new OracleParameter("P_STATUS", OracleDbType.Varchar2, 4000) { Direction = ParameterDirection.Output };
            cmd.Parameters.Add(status);
            cmd.Parameters.Add("P_CURSOR", OracleDbType.RefCursor).Direction = ParameterDirection.Output;
            return cmd;
        }

        private static long? ToLong(object v) =>
            v == null || v == DBNull.Value ? null : v is OracleDecimal d ? d.ToInt64() : Convert.ToInt64(v);
    }
}