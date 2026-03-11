using CRMSystem.Domain.Common;
using CRMSystem.Domain.Enums;

namespace CRMSystem.Domain.Entities;

public class Lead : BaseEntity
{
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string Company { get; set; } = string.Empty;
    public decimal EstimatedValue { get; set; }
    public LeadStatus Status { get; set; } = LeadStatus.New;
}