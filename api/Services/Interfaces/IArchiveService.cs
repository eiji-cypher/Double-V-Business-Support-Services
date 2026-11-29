using DoubleV.Api.DTOs.Archive;

namespace DoubleV.Api.Services.Interfaces;

public interface IArchiveService
{
    Task<IEnumerable<ArchivedRecordDto>> GetArchivedAsync(string? entityType = null);
    Task ArchiveAsync(ArchiveItemRequestDto dto, int actorUserId, string actorEmail, string actorRole);
    Task RestoreAsync(RestoreItemRequestDto dto, int actorUserId, string actorEmail, string actorRole);
}
