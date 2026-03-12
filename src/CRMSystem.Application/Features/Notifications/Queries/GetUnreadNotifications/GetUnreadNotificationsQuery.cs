using System.Collections.Generic;
using CRMSystem.Application.Messaging;
using CRMSystem.Domain.Entities;

namespace CRMSystem.Application.Features.Notifications.Queries.GetUnreadNotifications;

public class GetUnreadNotificationsQuery : IQuery<IReadOnlyList<Notification>>
{
    // Kullanıcı ID'sini token'dan (CurrentUserService) alacağımız için buraya parametre eklemiyoruz!
}