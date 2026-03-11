using MediatR;

namespace CRMSystem.Application.Messaging;

// Geriye değer döndürmeyen (void) Command'ler için
public interface ICommand : IRequest
{
}

// Geriye değer döndüren Command'ler için (Örn: Eklenen kaydın ID'si)
public interface ICommand<out TResponse> : IRequest<TResponse>
{
}