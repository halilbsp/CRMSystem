using System;
using System.Collections.Generic;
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
        // Türün adına göre (Örn: Customer -> Customers) koleksiyonu dinamik olarak seçiyoruz
        _collection = database.GetCollection<T>(typeof(T).Name + "s");
    }

    public async Task<T> GetByIdAsync(Guid id)
    {
        // Sadece silinmemiş olanları getir
        return await _collection.Find(x => x.Id == id && !x.IsDeleted).FirstOrDefaultAsync();
    }

    public async Task<IReadOnlyList<T>> GetAllAsync()
    {
        // Sadece silinmemiş olanları listele
        return await _collection.Find(x => !x.IsDeleted).ToListAsync();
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
        // Hard delete (Fiziksel silme)
        await _collection.DeleteOneAsync(x => x.Id == id);
    }

    public async Task SoftDeleteAsync(Guid id, string deletedBy)
    {
        // Soft delete (Mantıksal silme - Güncelleme işlemi)
        var update = Builders<T>.Update
            .Set(x => x.IsDeleted, true)
            .Set(x => x.DeletedAt, DateTime.UtcNow)
            .Set(x => x.DeletedBy, deletedBy);

        await _collection.UpdateOneAsync(x => x.Id == id, update);
    }
}