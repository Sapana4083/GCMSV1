using GCMS.Data;
using GCMS.Models;
using GCMS.Repository.Interfaces;
using Oracle.ManagedDataAccess.Client;
using Oracle.ManagedDataAccess.Types;
using System.Data;

namespace GCMS.Repository
{
    public class UserLoginRepository : IUserLoginRepository
    {
        private readonly OracleConnectionFactory _connectionFactory;

        public UserLoginRepository(OracleConnectionFactory connectionFactory)
        {
            _connectionFactory = connectionFactory;
        }

        // SP khud COMMIT/ROLLBACK TO SAVEPOINT karta hai, isliye C# transaction nahi
        public async Task<(long Id, string Status)> SaveAsync(UserLogin m)
        {
            using var conn = (OracleConnection)_connectionFactory.CreateConnection();
            conn.Open();

            using var cmd = new OracleCommand("PROC_USER_LOGIN", conn)
            {
                CommandType = CommandType.StoredProcedure,
                BindByName = true
            };

            void P(string n, OracleDbType t, object? v) =>
                cmd.Parameters.Add(n, t).Value = v ?? DBNull.Value;

            P("P_ACTION", OracleDbType.Int32, m.AxUsersId == 0 ? 1 : 2);

            var idParam = new OracleParameter("P_AXUSERSID", OracleDbType.Int64)
            {
                Direction = ParameterDirection.InputOutput,
                Value = m.AxUsersId == 0 ? DBNull.Value : m.AxUsersId
            };
            cmd.Parameters.Add(idParam);

            var statusParam = new OracleParameter("P_STATUS", OracleDbType.Varchar2, 4000)
            { Direction = ParameterDirection.Output };
            cmd.Parameters.Add(statusParam);

            P("P_USERNAME", OracleDbType.Varchar2, m.UserName);
            P("P_PASSWORD", OracleDbType.Varchar2, string.IsNullOrWhiteSpace(m.Password) ? null : m.Password);
            P("P_EMAIL", OracleDbType.Varchar2, m.Email);
            P("P_USERCAT", OracleDbType.Varchar2, m.UserCat);
            P("P_MEMNAME", OracleDbType.Varchar2, m.MemName);
            P("P_SSOID", OracleDbType.Varchar2, m.SsoId);
            P("P_USERGROUP", OracleDbType.Varchar2, m.UserGroup);
            P("P_STARTDATE", OracleDbType.Date, m.StartDate);
            P("P_ENDDATE", OracleDbType.Date, m.EndDate);
            P("P_COURT_NAME", OracleDbType.Int64, m.CourtName);
            P("P_DEPTNAME", OracleDbType.Int64, m.DeptName);
            P("P_COURT_TYPEID", OracleDbType.Int64, m.CourtTypeId);
            P("P_ISDEFAULT", OracleDbType.Varchar2, m.IsDefault);
            P("P_LOGGEDIN_SSOID", OracleDbType.Varchar2, m.LoggedInSsoId);
            P("P_LOGGEDIN_USER", OracleDbType.Varchar2, m.LoggedInUser);

            try
            {
                await cmd.ExecuteNonQueryAsync();
            }
            catch (OracleException ex)
            {
                throw new InvalidOperationException(ex.Message, ex);
            }

            long id = idParam.Value is OracleDecimal d && !d.IsNull ? d.ToInt64() : 0;
            string status = statusParam.Value?.ToString() ?? "";
            return (id, status);
        }

        // ── Dropdown lookups (table/column names apne schema ke hisaab se confirm karo) ──
        public Task<List<UserLookupItem>> GetCourtTypesAsync() =>
            GetLookupAsync(@"SELECT COURT_TYPE_MASTID, COURT_TYPE
                             FROM COURT_TYPE_MAST
                             WHERE NVL(CANCEL,'F') = 'F'
                             ORDER BY COURT_TYPE");

        public Task<List<UserLookupItem>> GetCourtOfficesAsync() =>
            GetLookupAsync(@"SELECT COURT_NAME_MASTID, COURT_NAME
                             FROM COURT_NAME_MAST
                             WHERE NVL(CANCEL,'F') = 'F'
                               AND NVL(INACTIVE,'F') = 'F'
                             ORDER BY COURT_NAME");

        private async Task<List<UserLookupItem>> GetLookupAsync(string sql)
        {
            var list = new List<UserLookupItem>();

            using var conn = (OracleConnection)_connectionFactory.CreateConnection();
            conn.Open();

            using var cmd = (OracleCommand)conn.CreateCommand();
            cmd.CommandText = sql;

            using var r = await cmd.ExecuteReaderAsync();
            while (await r.ReadAsync())
            {
                list.Add(new UserLookupItem
                {
                    Id = r[0] is OracleDecimal d ? d.ToInt64() : Convert.ToInt64(r[0]),
                    Name = r[1]?.ToString()
                });
            }
            return list;
        }
    }
}