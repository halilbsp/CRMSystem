using System;
using System.Linq.Expressions;
using CRMSystem.Application.Interfaces;
using Hangfire;

namespace CRMSystem.Infrastructure.Services;

public class HangfireJobService : IBackgroundJobService
{
    private readonly IBackgroundJobClient _backgroundJobClient;
    private readonly IRecurringJobManager _recurringJobManager;

    public HangfireJobService(IBackgroundJobClient backgroundJobClient, IRecurringJobManager recurringJobManager)
    {
        _backgroundJobClient = backgroundJobClient;
        _recurringJobManager = recurringJobManager;
    }

    public string Enqueue(Expression<Action> methodCall) => _backgroundJobClient.Enqueue(methodCall);
    
    public string Enqueue<T>(Expression<Action<T>> methodCall) => _backgroundJobClient.Enqueue<T>(methodCall);
    
    public string Schedule(Expression<Action> methodCall, TimeSpan delay) => _backgroundJobClient.Schedule(methodCall, delay);
    
    public string Schedule<T>(Expression<Action<T>> methodCall, TimeSpan delay) => _backgroundJobClient.Schedule<T>(methodCall, delay);
    
    public void AddOrUpdateRecurringJob(string recurringJobId, Expression<Action> methodCall, string cronExpression) => 
        _recurringJobManager.AddOrUpdate(recurringJobId, methodCall, cronExpression);
        
    public void AddOrUpdateRecurringJob<T>(string recurringJobId, Expression<Action<T>> methodCall, string cronExpression) => 
        _recurringJobManager.AddOrUpdate<T>(recurringJobId, methodCall, cronExpression);
        
    public void RemoveRecurringJob(string recurringJobId) => _recurringJobManager.RemoveIfExists(recurringJobId);
}