using System;
using System.Collections.Generic;
using System.Linq.Expressions;
using System.Threading.Tasks;
using CRMSystem.Domain.Common;

namespace CRMSystem.Application.Interfaces;

public interface IGenericRepository<T> where T : BaseEntity
{
    Task<T> GetByIdAsync(Guid id);
    Task<IReadOnlyList<T>> GetAllAsync();
    
    // YENİ: LINQ ile özel filtreleme yapabilmek için FindAsync eklendi 🔍
    Task<IReadOnlyList<T>> FindAsync(Expression<Func<T, bool>> predicate);
    
    Task<T> AddAsync(T entity);
    Task UpdateAsync(T entity);
    Task DeleteAsync(Guid id);
    Task SoftDeleteAsync(Guid id, string deletedBy);
}