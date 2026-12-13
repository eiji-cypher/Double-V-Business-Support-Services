using DoubleV.Api.DTOs.Clients;
using DoubleV.Api.DTOs.Compliance;
using DoubleV.Api.DTOs.Users;

namespace DoubleV.Api.Services.Interfaces;

public interface IUserManagementService
{
    Task<IEnumerable<UserSummaryDto>> GetUsersAsync(string? roleFilter = null);
    Task<UserSummaryDto> CreateUserAsync(CreateUserDto dto, int actorUserId, string actorEmail, string actorRole);
    Task ToggleUserActiveAsync(int targetUserId, bool isActive, int actorUserId, string actorEmail, string actorRole);

    Task<IEnumerable<ClientSummaryDto>> GetClientsAsync(int userId, string role);
    Task AssignStaffToClientAsync(int clientId, int? staffUserId, int actorUserId, string actorEmail, string actorRole);
    Task<IEnumerable<AuditLogDto>> GetAuditLogsAsync(int take = 50);
}
