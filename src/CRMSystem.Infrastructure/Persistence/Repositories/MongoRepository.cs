using System;
using System.Collections.Generic;
using System.Linq.Expressions;
using System.Threading.Tasks;
using CRMSystem.Application.Interfaces;
using CRMSystem.Domain.Common;
using MongoDB.Driver;

namespace CRMSystem.Infrastructure.Persistence.Repositories;

public class MongoRepository<T> : IGenericRepository<T> where T : BaseEntity
{
    private readonly IMongoCollection<T> _collection;

    public MongoRepository(IMongoDatabase database)
    {
        _collection = database.GetCollection<T>(typeof(T).Name + "s");
    }

    public async Task<T> GetByIdAsync(Guid id)
    {
        return await _collection.Find(x => x.Id == id && !x.IsDeleted).FirstOrDefaultAsync();
    }

    public async Task<IReadOnlyList<T>> GetAllAsync()
    {
        return await _collection.Find(x => !x.IsDeleted).ToListAsync();
    }

    // YENİ EKLENEN FİLTRELEME METODU 🔍
    public async Task<IReadOnlyList<T>> FindAsync(Expression<Func<T, bool>> predicate)
    {
        // Hem kullanıcının filtresini (predicate) hem de IsDeleted=false kuralını birleştiriyoruz
        var filter = Builders<T>.Filter.Where(predicate) & Builders<T>.Filter.Eq(x => x.IsDeleted, false);
        return await _collection.Find(filter).ToListAsync();
    }

    public async Task<T> AddAsync(T entity)
    {
        await _collection.InsertOneAsync(entity);
        return entity;
    }

    public async Task UpdateAsync(T entity)
    {
        entity.LastModifiedAt = DateTime.UtcNow;
        await _collection.ReplaceOneAsync(x => x.Id == entity.Id, entity);
    }

    public async Task DeleteAsync(Guid id)
    {
        await _collection.DeleteOneAsync(x => x.Id == id);
    }

    public async Task SoftDeleteAsync(Guid id, string deletedBy)
    {
        var update = Builders<T>.Update
            .Set(x => x.IsDeleted, true)
            .Set(x => x.DeletedAt, DateTime.UtcNow)
            .Set(x => x.DeletedBy, deletedBy);

        await _collection.UpdateOneAsync(x => x.Id == id, update);
    }
}