using CRMSystem.Application.Interfaces;
using CRMSystem.Domain.Entities;
using MediatR;
using System.Threading;
using System.Threading.Tasks;

namespace CRMSystem.Application.Features.Customers.Commands.CreateCustomer;

public class CreateCustomerCommandHandler : IRequestHandler<CreateCustomerCommand, string>
{
    private readonly IGenericRepository<Customer> _customerRepository;

    public CreateCustomerCommandHandler(IGenericRepository<Customer> customerRepository)
    {
        _customerRepository = customerRepository;
    }

    public async Task<string> Handle(CreateCustomerCommand request, CancellationToken cancellationToken)
    {
        // 🌟 Eski FirstName, LastName saçmalığını sildik! Artık direkt Pulsea modelimizi kullanıyoruz.
        var customer = new Customer
        {
            Name = request.Name,
            Company = request.Company,
            Email = request.Email,
            Status = request.Status
        };

        await _customerRepository.AddAsync(customer);
        
        return customer.Id.ToString();
    }
}