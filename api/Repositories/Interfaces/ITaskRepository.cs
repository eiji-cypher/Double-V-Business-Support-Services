using DoubleV.Api.Models;

namespace DoubleV.Api.Repositories.Interfaces;

public interface ITaskRepository
{
    Task<IEnumerable<ComplianceTask>> GetByClientAsync(int clientId);
    Task<IEnumerable<ComplianceTask>> GetByAssignedStaffAsync(int staffUserId);
    Task<IEnumerable<ComplianceTask>> GetAllAsync();
    Task<ComplianceTask?> GetByIdAsync(int id);
    Task<int> CreateAsync(ComplianceTask task);
    Task ToggleCompletionAsync(int id, bool isCompleted);
}
