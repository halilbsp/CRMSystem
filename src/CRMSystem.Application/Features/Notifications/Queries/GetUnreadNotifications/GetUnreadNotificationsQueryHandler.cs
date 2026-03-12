using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using CRMSystem.Application.Interfaces;
using CRMSystem.Application.Messaging;
using CRMSystem.Domain.Entities;

namespace CRMSystem.Application.Features.Notifications.Queries.GetUnreadNotifications;

public class GetUnreadNotificationsQueryHandler : IQueryHandler<GetUnreadNotificationsQuery, IReadOnlyList<Notification>>
{
    private readonly IGenericRepository<Notification> _repository;
    private readonly ICurrentUserService _currentUserService;

    public GetUnreadNotificationsQueryHandler(IGenericRepository<Notification> repository, ICurrentUserService currentUserService)
    {
        _repository = repository;
        _currentUserService = currentUserService;
    }

    public async Task<IReadOnlyList<Notification>> Handle(GetUnreadNotificationsQuery request, CancellationToken cancellationToken)
    {
        var userId = _currentUserService.UserId;
        
        if (string.IsNullOrEmpty(userId))
            return new List<Notification>();

        // FindAsync metodumuzu kullanarak sadece giriş yapmış kullanıcıya ait, okunmamış bildirimleri çekiyoruz
        return await _repository.FindAsync(x => x.UserId == userId && !x.IsRead);
    }
}