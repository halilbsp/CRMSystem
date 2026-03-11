using System;
using System.Threading;
using System.Threading.Tasks;
using CRMSystem.Application.Interfaces;
using CRMSystem.Application.Messaging;
using CRMSystem.Domain.Entities;

namespace CRMSystem.Application.Features.Customers.Commands.CreateCustomer;

public class CreateCustomerCommandHandler : ICommandHandler<CreateCustomerCommand, Guid>
{
    private readonly IGenericRepository<Customer> _repository;

    public CreateCustomerCommandHandler(IGenericRepository<Customer> repository)
    {
        _repository = repository;
    }

    public async Task<Guid> Handle(CreateCustomerCommand request, CancellationToken cancellationToken)
    {
        var customer = new Customer
        {
            FirstName = request.FirstName,
            LastName = request.LastName,
            Email = request.Email,
            Phone = request.Phone,
            Company = request.Company
        };

        await _repository.AddAsync(customer);
        
        return customer.Id;
    }
}