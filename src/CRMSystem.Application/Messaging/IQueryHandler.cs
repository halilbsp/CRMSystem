using MediatR;

namespace CRMSystem.Application.Messaging;

// Query'leri işleyecek olan Handler
public interface IQueryHandler<in TQuery, TResponse> : IRequestHandler<TQuery, TResponse>
    where TQuery : IQuery<TResponse>
{
}