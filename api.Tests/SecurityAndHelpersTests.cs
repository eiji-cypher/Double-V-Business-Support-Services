using DoubleV.Api.Common;
using DoubleV.Api.Common.Security;
using Xunit;

namespace DoubleV.Api.Tests;

public class SecurityAndHelpersTests
{
    [Fact]
    public void PasswordHasher_HashAndVerify_SucceedsForMatchingPassword()
    {
        string hash = PasswordHasher.Hash("SecureTax#2026");

        Assert.True(PasswordHasher.Verify("SecureTax#2026", hash));
        Assert.False(PasswordHasher.Verify("WrongPassword!", hash));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("invalid-format")]
    [InlineData("v2.100000.AAAA.BBBB")]
    [InlineData("v1.-5.AAAA.BBBB")]
    [InlineData("v1.100000.NOT_BASE64!.NOT_BASE64!")]
    public void PasswordHasher_Verify_HandlesMalformedHashesWithoutThrowing(string? badHash)
    {
        Assert.False(PasswordHasher.Verify("AnyPassword123", badHash));
    }

    [Theory]
    [InlineData("Elena Navarro", "EN")]
    [InlineData("Victoria Velasquez", "VV")]
    [InlineData("Single", "S")]
    [InlineData("   ", "DV")]
    [InlineData(null, "DV")]
    public void AvatarHelper_BuildInitials_ReturnsExpectedInitials(string? fullName, string expected)
    {
        Assert.Equal(expected, AvatarHelper.BuildInitials(fullName));
    }
}

