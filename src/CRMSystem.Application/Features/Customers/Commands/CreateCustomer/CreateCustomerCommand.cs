using System;
using CRMSystem.Application.Messaging;

namespace CRMSystem.Application.Features.Customers.Commands.CreateCustomer;

// Geriye oluşturulan müşterinin ID'sini (Guid) döndürecek
public class CreateCustomerCommand : ICommand<Guid>
{
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string Company { get; set; } = string.Empty;
}