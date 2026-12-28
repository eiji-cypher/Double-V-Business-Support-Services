using DoubleV.Api.Models;

namespace DoubleV.Api.Repositories.Interfaces;

public interface IProfileChangeRepository
{
    Task<int> CreateAsync(ProfileChangeRequest request);
    Task<ProfileChangeRequest?> GetByIdAsync(int id);
    Task<IEnumerable<ProfileChangeRequest>> GetByRequesterAsync(int userId);
    Task<IEnumerable<ProfileChangeRequest>> GetAllAsync(string? status = null);
    Task<bool> UpdateReviewAsync(int id, string status, int reviewerUserId, string? reviewNotes);
}
