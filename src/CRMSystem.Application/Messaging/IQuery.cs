using MediatR;

namespace CRMSystem.Application.Messaging;

// Query'ler her zaman geriye bir veri (TResponse) döndürmek zorundadır
public interface IQuery<out TResponse> : IRequest<TResponse>
{
}