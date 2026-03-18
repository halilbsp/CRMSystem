using MediatR;

namespace CRMSystem.Application.Features.Customers.Commands.CreateCustomer;

public class CreateCustomerCommand : IRequest<string>
{
    public string Name { get; set; } = string.Empty;
    public string Company { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Status { get; set; } = "Aktif";
}