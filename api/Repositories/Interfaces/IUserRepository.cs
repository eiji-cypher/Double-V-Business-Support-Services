using DoubleV.Api.Models;

namespace DoubleV.Api.Repositories.Interfaces;

public interface IUserRepository
{
    Task<User?> GetByEmailAsync(string email);
    Task<User?> GetByIdAsync(int id);
    Task<IEnumerable<User>> GetAllAsync(string? roleFilter = null);
    Task<int?> GetRoleIdByNameAsync(string roleName);
    Task<int> CreateAsync(User user);
    Task UpdateAsync(User user);
    Task UpdateLastLoginAsync(int userId);
    Task SetActiveStatusAsync(int userId, bool isActive);
}
