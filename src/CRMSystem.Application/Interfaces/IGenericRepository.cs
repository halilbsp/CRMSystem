using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using CRMSystem.Domain.Common;

namespace CRMSystem.Application.Interfaces;

public interface IGenericRepository<T> where T : BaseEntity
{
    Task<T> GetByIdAsync(Guid id);
    Task<IReadOnlyList<T>> GetAllAsync();
    Task<T> AddAsync(T entity);
    Task UpdateAsync(T entity);
    Task DeleteAsync(Guid id);
    Task SoftDeleteAsync(Guid id, string deletedBy);
}