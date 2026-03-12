using System.Threading.Tasks;
using CRMSystem.Application.Interfaces;
using CRMSystem.Domain.Entities;

namespace CRMSystem.Infrastructure.Services;

public class ActivityLogService : IActivityLogService
{
    private readonly IGenericRepository<ActivityLog> _repository;
    private readonly ICurrentUserService _currentUserService;

    public ActivityLogService(IGenericRepository<ActivityLog> repository, ICurrentUserService currentUserService)
    {
        _repository = repository;
        _currentUserService = currentUserService;
    }

    public async Task LogActivityAsync(string action, string entityName, string entityId, string details = "")
    {
        var log = new ActivityLog
        {
            Action = action,
            EntityName = entityName,
            EntityId = entityId,
            UserId = _currentUserService.UserId ?? "Sistem", // Eğer login olan biri yoksa "Sistem" yaz
            Details = details
        };

        await _repository.AddAsync(log);
    }
}