using DoubleV.Api.Models;

namespace DoubleV.Api.Repositories.Interfaces;

public interface IArchiveRepository
{
    Task<IEnumerable<ArchivedRecord>> GetArchivedRecordsAsync(string? entityType = null);
    Task<bool> ArchiveEntityAsync(string entityType, int entityId, int actorUserId, string? reason);
    Task<bool> RestoreEntityAsync(string entityType, int entityId);
}
