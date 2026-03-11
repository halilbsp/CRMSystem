using MediatR;

namespace CRMSystem.Application.Messaging;

// Geriye değer döndürmeyen Command'leri işleyecek Handler
public interface ICommandHandler<in TCommand> : IRequestHandler<TCommand>
    where TCommand : ICommand
{
}

// Geriye değer döndüren Command'leri işleyecek Handler
public interface ICommandHandler<in TCommand, TResponse> : IRequestHandler<TCommand, TResponse>
    where TCommand : ICommand<TResponse>
{
}