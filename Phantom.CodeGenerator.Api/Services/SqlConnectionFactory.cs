using Microsoft.Data.SqlClient;

namespace Phantom.CodeGenerator.Api.Services;

public sealed class SqlConnectionFactory(IConfiguration configuration)
{
    public SqlConnection Create(string? databaseName = null)
    {
        string server = configuration["ConnectionStrings:Server"]
            ?? throw new InvalidOperationException("ConnectionStrings:Server is required.");

        if (string.IsNullOrWhiteSpace(server))
            throw new InvalidOperationException("ConnectionStrings:Server is required.");

        string userId = configuration["ConnectionStrings:UserId"] ?? string.Empty;
        string password = configuration["ConnectionStrings:Password"] ?? string.Empty;
        string timeoutValue = configuration["ConnectionStrings:ConnectionTimeout"] ?? "30";

        if (!int.TryParse(timeoutValue, out int timeout) || timeout < 1)
            throw new InvalidOperationException("ConnectionStrings:ConnectionTimeout must be a positive integer.");

        bool hasUserId = !string.IsNullOrWhiteSpace(userId);
        bool hasPassword = !string.IsNullOrWhiteSpace(password);
        if (hasUserId != hasPassword)
            throw new InvalidOperationException("Set both ConnectionStrings:UserId and ConnectionStrings:Password, or leave both blank to use Windows authentication.");

        var builder = new SqlConnectionStringBuilder
        {
            DataSource = server,
            InitialCatalog = string.IsNullOrWhiteSpace(databaseName) ? "master" : databaseName,
            ConnectTimeout = timeout,
            TrustServerCertificate = true
        };

        if (hasUserId)
        {
            builder.UserID = userId;
            builder.Password = password;
        }
        else
        {
            builder.IntegratedSecurity = true;
        }

        return new SqlConnection(builder.ConnectionString);
    }
}
