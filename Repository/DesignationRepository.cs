using GCMS.Data;
using GCMS.Models;
using GCMS.Repository.Interfaces;
using Oracle.ManagedDataAccess.Client;
using System.Data;

namespace GCMS.Repository
{
    public class DesignationRepository : IDesignationRepository
    {
        private const string Proc = "PROC_DESIGNATION_MASTER";
        private readonly OracleConnectionFactory _connectionFactory;

        public DesignationRepository(OracleConnectionFactory connectionFactory)
        {
            _connectionFactory = connectionFactory;
        }

        // GET ALL (V_INPUT = 5) — SP pagination + search support karta hai
        public async Task<List<DesignationMaster>> GetAllAsync(int pageNo, int rowCnt)
        {
            var list = new List<DesignationMaster>();

            using var conn = (OracleConnection)_connectionFactory.CreateConnection();
            conn.Open();
            using var cmd = CreateCmd(conn, 5);

            cmd.Parameters.Add("P_ROW_CNT", OracleDbType.Int32).Value = rowCnt;
            cmd.Parameters.Add("P_PAGE_NO", OracleDbType.Int32).Value = pageNo;
            cmd.Parameters.Add("P_SEARCH_TEXT", OracleDbType.Varchar2).Value = DBNull.Value;
            cmd.Parameters.Add("OUT_CURSOR", OracleDbType.RefCursor).Direction = ParameterDirection.Output;

            using var reader = await cmd.ExecuteReaderAsync();
            ThrowIfError(reader);

            while (await reader.ReadAsync())
                list.Add(MapReader(reader));

            return list;
        }

        // GET BY ID (V_INPUT = 3)
        public async Task<DesignationMaster?> GetByIdAsync(long id)
        {
            using var conn = (OracleConnection)_connectionFactory.CreateConnection();
            conn.Open();
            using var cmd = CreateCmd(conn, 3);

            cmd.Parameters.Add("P_CM_RCSAT_DESIGNID", OracleDbType.Int64).Value = id;
            cmd.Parameters.Add("OUT_CURSOR", OracleDbType.RefCursor).Direction = ParameterDirection.Output;

            using var reader = await cmd.ExecuteReaderAsync();
            ThrowIfError(reader);

            return await reader.ReadAsync() ? MapReader(reader) : null;
        }

        // ADD (V_INPUT = 1) — SP khud COMMIT karta hai
        public async Task AddAsync(DesignationMaster model)
        {
            using var conn = (OracleConnection)_connectionFactory.CreateConnection();
            conn.Open();
            using var cmd = CreateCmd(conn, 1);

            cmd.Parameters.Add("P_DESG_NAME", OracleDbType.Varchar2).Value = model.DesgName ?? (object)DBNull.Value;
            cmd.Parameters.Add("P_DESG_NAMEHI", OracleDbType.Varchar2).Value = model.DesgNameHi ?? (object)DBNull.Value;
            cmd.Parameters.Add("P_DESGENGHI", OracleDbType.Varchar2).Value = model.DesgEngHi ?? (object)DBNull.Value;
            cmd.Parameters.Add("P_CREATEDBY", OracleDbType.Varchar2).Value = model.CreatedBy ?? (object)DBNull.Value;
            cmd.Parameters.Add("P_INACTIVE", OracleDbType.Varchar2).Value = model.InActive ?? "0";
            cmd.Parameters.Add("OUT_CURSOR", OracleDbType.RefCursor).Direction = ParameterDirection.Output;

            using var reader = await cmd.ExecuteReaderAsync();
            if (await reader.ReadAsync()) ThrowIfStatusError(reader);
        }

        // UPDATE (V_INPUT = 2)
        public async Task UpdateAsync(DesignationMaster model)
        {
            using var conn = (OracleConnection)_connectionFactory.CreateConnection();
            conn.Open();
            using var cmd = CreateCmd(conn, 2);

            cmd.Parameters.Add("P_CM_RCSAT_DESIGNID", OracleDbType.Int64).Value = model.CmRcsatDesignTmpId;
            cmd.Parameters.Add("P_DESG_NAME", OracleDbType.Varchar2).Value = model.DesgName ?? (object)DBNull.Value;
            cmd.Parameters.Add("P_DESG_NAMEHI", OracleDbType.Varchar2).Value = model.DesgNameHi ?? (object)DBNull.Value;
            cmd.Parameters.Add("P_DESGENGHI", OracleDbType.Varchar2).Value = model.DesgEngHi ?? (object)DBNull.Value;
            cmd.Parameters.Add("P_CREATEDBY", OracleDbType.Varchar2).Value = model.CreatedBy ?? (object)DBNull.Value; // SP isse USERNAME set karta hai
            cmd.Parameters.Add("P_INACTIVE", OracleDbType.Varchar2).Value = model.InActive ?? "0";
            cmd.Parameters.Add("OUT_CURSOR", OracleDbType.RefCursor).Direction = ParameterDirection.Output;

            using var reader = await cmd.ExecuteReaderAsync();
            if (await reader.ReadAsync()) ThrowIfStatusError(reader);
        }

        // DROPDOWN (V_INPUT = 6) — sirf department-mapped designations
        public async Task<List<DesignationMaster>> GetDesignationDDL(int pageNo, int rowCnt)
        {
            var list = new List<DesignationMaster>();

            using var conn = (OracleConnection)_connectionFactory.CreateConnection();
            conn.Open();
            using var cmd = CreateCmd(conn, 6);
            cmd.Parameters.Add("OUT_CURSOR", OracleDbType.RefCursor).Direction = ParameterDirection.Output;

            using var reader = await cmd.ExecuteReaderAsync();
            ThrowIfError(reader);

            while (await reader.ReadAsync())
            {
                list.Add(new DesignationMaster
                {
                    CmRcsatDesignTmpId = Convert.ToInt64(reader["CM_RCSAT_DESIGNID"]),
                    DesgName = reader["DESG_NAME"]?.ToString(),
                    DesgNameHi = reader["DESG_NAMEHI"]?.ToString(),
                    DesgEngHi = reader["DESGENGHI"]?.ToString()
                });
            }
            return list;
        }

        // ── Helpers ──
        private static OracleCommand CreateCmd(OracleConnection conn, int input)
        {
            var cmd = new OracleCommand(Proc, conn)
            {
                CommandType = CommandType.StoredProcedure,
                BindByName = true
            };
            cmd.Parameters.Add("V_INPUT", OracleDbType.Int32).Value = input;
            return cmd;
        }

        // SP error par data ki jagah STATUS/MESSAGE cursor deta hai (ORA-50033 isi se aata tha)
        private static void ThrowIfError(OracleDataReader reader)
        {
            if (HasColumn(reader, "STATUS") && HasColumn(reader, "MESSAGE") && !HasColumn(reader, "CM_RCSAT_DESIGNID"))
            {
                string? msg = null;
                if (reader.Read()) msg = reader["MESSAGE"]?.ToString();
                throw new InvalidOperationException(msg ?? "Procedure returned an error.");
            }
        }

        private static void ThrowIfStatusError(OracleDataReader reader)
        {
            if (!HasColumn(reader, "STATUS")) return;
            if (string.Equals(reader["STATUS"]?.ToString(), "ERROR", StringComparison.OrdinalIgnoreCase))
                throw new InvalidOperationException(reader["MESSAGE"]?.ToString());
        }

        private static bool HasColumn(OracleDataReader reader, string name)
        {
            for (int i = 0; i < reader.FieldCount; i++)
                if (reader.GetName(i).Equals(name, StringComparison.OrdinalIgnoreCase)) return true;
            return false;
        }

        private static DesignationMaster MapReader(OracleDataReader reader)
        {
            return new DesignationMaster
            {
                CmRcsatDesignTmpId = Convert.ToInt64(reader["CM_RCSAT_DESIGNID"]),
                Cancel = reader["CANCEL"]?.ToString(),
                DesgName = reader["DESG_NAME"]?.ToString(),
                DesgNameHi = reader["DESG_NAMEHI"]?.ToString(),
                DesgEngHi = reader["DESGENGHI"]?.ToString(),
                DesgCode = reader["DESG_CODE"]?.ToString(),
                InActive = reader["INACTIVE"]?.ToString(),
                CreatedBy = reader["CREATEDBY"]?.ToString(),
                CreatedOn = reader["CREATEDON"] == DBNull.Value ? null : Convert.ToDateTime(reader["CREATEDON"]),
                ModifiedOn = reader["MODIFIEDON"] == DBNull.Value ? null : Convert.ToDateTime(reader["MODIFIEDON"])
            };
        }
    }
}