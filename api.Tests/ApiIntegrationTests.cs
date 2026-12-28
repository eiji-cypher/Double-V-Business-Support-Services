using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Xunit;

namespace DoubleV.Api.Tests;

public class ApiIntegrationTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly HttpClient _client;

    public ApiIntegrationTests(WebApplicationFactory<Program> factory)
    {
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task HealthEndpoint_ReturnsHealthy()
    {
        var resp = await _client.GetAsync("/api/health");
        Assert.Equal(HttpStatusCode.OK, resp.StatusCode);
        var text = await resp.Content.ReadAsStringAsync();
        Assert.Contains("Healthy", text);
    }

    [Fact]
    public async Task Auth_InvalidLogin_Returns401WithApiResponseShape()
    {
        var resp = await _client.PostAsJsonAsync("/api/auth/login", new { email = "client1@doublev.ph", password = "WrongPassword!" });
        Assert.Equal(HttpStatusCode.Unauthorized, resp.StatusCode);

        using var doc = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
        Assert.False(doc.RootElement.GetProperty("success").GetBoolean());
    }

    [Theory]
    [InlineData("client1@doublev.ph", "Client@123", "Client", "/api/dashboard/client")]
    [InlineData("staff1@doublev.ph", "Staff@123", "Staff", "/api/dashboard/staff")]
    [InlineData("admin@doublev.ph", "Admin@123", "Admin", "/api/dashboard/admin")]
    [InlineData("superadmin@doublev.ph", "SuperAdmin@123", "SuperAdmin", "/api/dashboard/superadmin")]
    public async Task AuthAndDashboard_AllFourRoles_Succeed(string email, string password, string expectedRole, string dashboardUrl)
    {
        string token = await SignInAsync(email, password);

        using var req = new HttpRequestMessage(HttpMethod.Get, dashboardUrl);
        req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        var resp = await _client.SendAsync(req);

        Assert.Equal(HttpStatusCode.OK, resp.StatusCode);
        using var doc = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
        Assert.True(doc.RootElement.GetProperty("success").GetBoolean());

        using var meReq = new HttpRequestMessage(HttpMethod.Get, "/api/auth/me");
        meReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        var meResp = await _client.SendAsync(meReq);
        Assert.Equal(HttpStatusCode.OK, meResp.StatusCode);
        using var meDoc = JsonDocument.Parse(await meResp.Content.ReadAsStringAsync());
        Assert.Equal(expectedRole, meDoc.RootElement.GetProperty("data").GetProperty("role").GetString());
    }

    [Fact]
    public async Task RosterCounts_MatchExactlyOneSuperAdminOneAdminTwentyStaffFortyClients()
    {
        string superAdminToken = await SignInAsync("superadmin@doublev.ph", "SuperAdmin@123");

        using var req = new HttpRequestMessage(HttpMethod.Get, "/api/dashboard/superadmin");
        req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", superAdminToken);
        var resp = await _client.SendAsync(req);
        Assert.Equal(HttpStatusCode.OK, resp.StatusCode);

        using var doc = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
        var data = doc.RootElement.GetProperty("data");
        var dist = data.GetProperty("roleDistribution");

        Assert.Equal(62, data.GetProperty("totalUsers").GetInt32());
        Assert.Equal(40, data.GetProperty("totalClients").GetInt32());
        Assert.Equal(1, dist.GetProperty("SuperAdmin").GetInt32());
        Assert.Equal(1, dist.GetProperty("Admin").GetInt32());
        Assert.Equal(20, dist.GetProperty("Staff").GetInt32());
        Assert.Equal(40, dist.GetProperty("Client").GetInt32());
    }

    [Fact]
    public async Task RbacAndIdor_ClientCannotAccessAdminEndpointsOrArchive()
    {
        string clientToken = await SignInAsync("client1@doublev.ph", "Client@123");

        foreach (string restrictedUrl in new[] { "/api/users", "/api/auditlogs", "/api/archive", "/api/dashboard/admin", "/api/dashboard/superadmin" })
        {
            using var req = new HttpRequestMessage(HttpMethod.Get, restrictedUrl);
            req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", clientToken);
            var resp = await _client.SendAsync(req);
            Assert.Equal(HttpStatusCode.Forbidden, resp.StatusCode);
        }

        using var archiveReq = new HttpRequestMessage(HttpMethod.Post, "/api/archive");
        archiveReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", clientToken);
        archiveReq.Content = JsonContent.Create(new { entityType = "ComplianceTask", entityId = 1, reason = "Unauthorized attempt" });
        var archiveResp = await _client.SendAsync(archiveReq);
        Assert.Equal(HttpStatusCode.Forbidden, archiveResp.StatusCode);
    }

    [Fact]
    public async Task DocumentValidation_RejectsInvalidFileExtensionWith400()
    {
        string clientToken = await SignInAsync("client1@doublev.ph", "Client@123");

        using var req = new HttpRequestMessage(HttpMethod.Post, "/api/documents");
        req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", clientToken);
        req.Content = JsonContent.Create(new { fileName = "payload.html", category = "Supporting Document", fileSizeBytes = 2048 });
        var resp = await _client.SendAsync(req);

        Assert.Equal(HttpStatusCode.BadRequest, resp.StatusCode);
        using var doc = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
        Assert.False(doc.RootElement.GetProperty("success").GetBoolean());
    }

    private async Task<string> SignInAsync(string email, string password)
    {
        var resp = await _client.PostAsJsonAsync("/api/auth/login", new { email, password });
        resp.EnsureSuccessStatusCode();
        using var doc = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
        return doc.RootElement.GetProperty("data").GetProperty("token").GetString()!;
    }
}
