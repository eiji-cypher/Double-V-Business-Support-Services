using DoubleV.Api.Models;

namespace DoubleV.Api.Repositories.Interfaces;

public interface IAuditLogRepository
{
    Task AddAsync(AuditLog log);
    Task<IEnumerable<AuditLog>> GetRecentAsync(int take = 50);
}
