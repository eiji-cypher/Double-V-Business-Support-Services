using DoubleV.Api.DTOs.Profile;

namespace DoubleV.Api.Services.Interfaces;

public interface IProfileSettingsService
{
    Task<MySettingsDto> GetMySettingsAsync(int userId);
    Task<ProfileUpdateResultDto> SubmitProfileUpdateAsync(int userId, string role, UpdateMyProfileDto dto);
    Task<IEnumerable<ProfileChangeRequestDto>> GetChangeRequestsAsync(string? status = null);
    Task<ProfileChangeRequestDto> ReviewChangeRequestAsync(int requestId, ReviewChangeRequestDto dto, int reviewerId, string reviewerEmail, string reviewerRole);
}
