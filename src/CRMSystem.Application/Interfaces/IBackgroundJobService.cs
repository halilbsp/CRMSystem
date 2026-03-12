using System;
using System.Linq.Expressions;

namespace CRMSystem.Application.Interfaces;

/// <summary>
/// Sistem genelinde arka plan islerini (Background Jobs) yoneten soyutlama katmani.
/// </summary>
public interface IBackgroundJobService
{
    // Hemen calistirilacak (Fire-and-forget) isler icin
    string Enqueue(Expression<Action> methodCall);
    string Enqueue<T>(Expression<Action<T>> methodCall);
    
    // Belirli bir sure sonra calistirilacak isler icin
    string Schedule(Expression<Action> methodCall, TimeSpan delay);
    string Schedule<T>(Expression<Action<T>> methodCall, TimeSpan delay);
    
    // Tekrar eden (Cron) isler icin
    void AddOrUpdateRecurringJob(string recurringJobId, Expression<Action> methodCall, string cronExpression);
    void AddOrUpdateRecurringJob<T>(string recurringJobId, Expression<Action<T>> methodCall, string cronExpression);
    
    // Tekrar eden isi silmek icin
    void RemoveRecurringJob(string recurringJobId);
}