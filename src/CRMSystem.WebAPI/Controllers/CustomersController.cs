using CRMSystem.Domain.Entities;
using Microsoft.AspNetCore.Mvc;
using System;
using System.Collections.Generic;
using System.IO;
using System.Text.Json;

namespace CRMSystem.WebAPI.Controllers;

[Route("api/[controller]")]
[ApiController]
public class CustomersController : ControllerBase
{
    private readonly string _filePath = "customers.json";

    public CustomersController()
    {
        // API ayağa kalktığında dosya yoksa, boş bir JSON dosyası oluşturur.
        if (!System.IO.File.Exists(_filePath))
        {
            System.IO.File.WriteAllText(_filePath, "[]");
        }
    }

    [HttpGet]
    public IActionResult GetAll()
    {
        var json = System.IO.File.ReadAllText(_filePath);
        var customers = JsonSerializer.Deserialize<List<Customer>>(json) ?? new List<Customer>();
        return Ok(customers);
    }

    [HttpPost]
    public IActionResult Create([FromBody] Customer customer)
    {
        var json = System.IO.File.ReadAllText(_filePath);
        var customers = JsonSerializer.Deserialize<List<Customer>>(json) ?? new List<Customer>();

        // BaseEntity'deki Id'miz Guid olduğu için yeni bir Guid atıyoruz.
        customer.Id = Guid.NewGuid();
        customers.Add(customer);

        // JSON'u okunabilir (alt alta) formatta dosyaya yazdırıyoruz.
        var options = new JsonSerializerOptions { WriteIndented = true };
        System.IO.File.WriteAllText(_filePath, JsonSerializer.Serialize(customers, options));

        return Ok(new { message = "Müşteri başarıyla JSON'a eklendi!", data = customer });
    }

    // 📌 Müşteriyi Güncelle (Düzenle)
    [HttpPut("{id}")]
    public IActionResult Update(Guid id, [FromBody] Customer updatedCustomer)
    {
        var json = System.IO.File.ReadAllText(_filePath);
        var customers = JsonSerializer.Deserialize<List<Customer>>(json) ?? new List<Customer>();

        var index = customers.FindIndex(c => c.Id == id);
        if (index == -1) return NotFound(new { message = "Müşteri bulunamadı!" });

        // Temel bilgileri koruyup diğerlerini güncelliyoruz
        customers[index].Name = updatedCustomer.Name;
        customers[index].Company = updatedCustomer.Company;
        customers[index].Email = updatedCustomer.Email;
        customers[index].Status = updatedCustomer.Status;
        customers[index].LastModifiedAt = DateTime.UtcNow;

        var options = new JsonSerializerOptions { WriteIndented = true };
        System.IO.File.WriteAllText(_filePath, JsonSerializer.Serialize(customers, options));

        return Ok(new { message = "Müşteri başarıyla güncellendi!" });
    }

    // 📌 Müşteriyi Sil
    [HttpDelete("{id}")]
    public IActionResult Delete(Guid id)
    {
        var json = System.IO.File.ReadAllText(_filePath);
        var customers = JsonSerializer.Deserialize<List<Customer>>(json) ?? new List<Customer>();

        var customer = customers.FirstOrDefault(c => c.Id == id);
        if (customer == null) return NotFound(new { message = "Müşteri bulunamadı!" });

        customers.Remove(customer);

        var options = new JsonSerializerOptions { WriteIndented = true };
        System.IO.File.WriteAllText(_filePath, JsonSerializer.Serialize(customers, options));

        return Ok(new { message = "Müşteri başarıyla silindi!" });
    }

    [HttpGet("stats")]
    public IActionResult GetStats()
    {
        var json = System.IO.File.ReadAllText(_filePath);
        var customers = JsonSerializer.Deserialize<List<Customer>>(json) ?? new List<Customer>();

        var stats = new
        {
            totalCustomers = customers.Count,
            activeCustomers = customers.Count(c => c.Status == "Aktif"),
            passiveCustomers = customers.Count(c => c.Status != "Aktif")
        };

        return Ok(stats);
    }
}