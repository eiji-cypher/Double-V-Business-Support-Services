using DoubleV.Api.Models;

namespace DoubleV.Api.Repositories.Interfaces;

public interface IClientRepository
{
    Task<ClientProfile?> GetByUserIdAsync(int userId);
    Task<ClientProfile?> GetByIdAsync(int clientId);
    Task<bool> TinExistsAsync(string tinNumber, int? excludeClientId = null);
    Task<IEnumerable<ClientProfile>> GetAllAsync();
    Task<IEnumerable<ClientProfile>> GetByAssignedStaffIdAsync(int staffUserId);
    Task<int> CreateAsync(ClientProfile client);
    Task UpdateAsync(ClientProfile client);
    Task<bool> AssignStaffAsync(int clientId, int? staffUserId);
    Task RecalculateComplianceRateAsync(int clientId);
    Task<IEnumerable<ComplianceTimelineItem>> GetTimelineAsync(int clientId, int fiscalYear);
}
