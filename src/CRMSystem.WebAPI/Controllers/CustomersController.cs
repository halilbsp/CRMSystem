using System;
using System.Threading.Tasks;
using CRMSystem.Application.Features.Customers.Commands.CreateCustomer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CRMSystem.WebAPI.Controllers;

[Authorize] // JWT olmadan bu Controller'a erişilemez! 🛑
public class CustomersController : BaseApiController
{
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateCustomerCommand command)
    {
        var result = await Mediator.Send(command);
        return Ok(result);
    }
}