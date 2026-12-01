namespace GCMS.Models;

public class CaveatRegistration
{
    public long CaveatRegId { get; set; }
    public string? ManualCaveatNumber { get; set; }
    public DateTime? ReceivingDate { get; set; }
    public string? CaveatType { get; set; }
    public long? AdvocateId { get; set; }
    public DateTime? ImpugnedOrderDate { get; set; }
    public long? IssuerDeptId { get; set; }
    public string? EmployeeName { get; set; }
    public long? DesignationId { get; set; }
}

public class CaveatLookupItem
{
    public long Id { get; set; }
    public string? Name { get; set; }
}