using DoubleV.Api.Models;

namespace DoubleV.Api.Repositories.Interfaces;

public interface ITaxFilingRepository
{
    Task<IEnumerable<TaxFiling>> GetByClientAsync(int clientId, int? fiscalYear = null);
    Task<IEnumerable<TaxFiling>> GetByAssignedStaffAsync(int staffUserId, int? fiscalYear = null);
    Task<IEnumerable<TaxFiling>> GetAllAsync(int? fiscalYear = null, string? status = null);
    Task<TaxFiling?> GetByIdAsync(int id);
    Task<bool> TaxFormTypeExistsAsync(int taxFormTypeId);
    Task<int> CreateAsync(TaxFiling filing);
    Task<bool> UpdateStatusAsync(int id, string status, string? referenceNumber, string? remarks, int? approvedByUserId);
    Task<IEnumerable<TaxFormType>> GetTaxFormTypesAsync();
}
