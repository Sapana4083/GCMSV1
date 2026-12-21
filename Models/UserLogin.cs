namespace GCMS.Models;

public class UserLogin
{
    public long AxUsersId { get; set; }
    public string? UserName { get; set; }
    public string? Password { get; set; }
    public string? Email { get; set; }
    public string? UserCat { get; set; }
    public string? MemName { get; set; }
    public string? SsoId { get; set; }

    // Role row
    public string? UserGroup { get; set; }
    public DateTime? StartDate { get; set; }
    public DateTime? EndDate { get; set; }

    // Court row
    public long? CourtName { get; set; }
    public long? DeptName { get; set; }
    public long? CourtTypeId { get; set; }
    public string? IsDefault { get; set; }

    // Logged-in user (audit) — client se nahi, controller session se set karta hai
    public string? LoggedInSsoId { get; set; }
    public string? LoggedInUser { get; set; }
}

public class UserLookupItem
{
    public long Id { get; set; }
    public string? Name { get; set; }
}