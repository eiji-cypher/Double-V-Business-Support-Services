using DoubleV.Api.Models;

namespace DoubleV.Api.Repositories.Interfaces;

public interface IDocumentRepository
{
    Task<IEnumerable<ClientDocument>> GetByClientAsync(int clientId);
    Task<IEnumerable<ClientDocument>> GetByAssignedStaffAsync(int staffUserId);
    Task<IEnumerable<ClientDocument>> GetAllAsync();
    Task<int> CreateAsync(ClientDocument document);
    Task UpdateStatusAsync(int id, string status);
}
