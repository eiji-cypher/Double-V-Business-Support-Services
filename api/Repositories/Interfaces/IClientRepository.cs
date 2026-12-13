using DoubleV.Api.Models;

namespace DoubleV.Api.Repositories.Interfaces;

public interface IClientRepository
{
    Task<ClientProfile?> GetByUserIdAsync(int userId);
    Task<ClientProfile?> GetByIdAsync(int clientId);
    Task<IEnumerable<ClientProfile>> GetAllAsync();
    Task<IEnumerable<ClientProfile>> GetByAssignedStaffIdAsync(int staffUserId);
    Task<int> CreateAsync(ClientProfile client);
    Task UpdateAsync(ClientProfile client);
    Task AssignStaffAsync(int clientId, int? staffUserId);
    Task<IEnumerable<ComplianceTimelineItem>> GetTimelineAsync(int clientId, int fiscalYear);
}
