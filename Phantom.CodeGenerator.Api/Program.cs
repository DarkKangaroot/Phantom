using Phantom.CodeGenerator.Api.Models;
using Phantom.CodeGenerator.Api.Services;
using Microsoft.Data.SqlClient;
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddOpenApi();

builder.Services.AddSingleton<SqlConnectionFactory>();
builder.Services.AddSingleton<SqlSchemaReader>();
builder.Services.AddSingleton<CSharpCodeGenerator>();

var app = builder.Build();

app.UseDefaultFiles();
app.UseStaticFiles();

app.MapOpenApi();
app.MapScalarApiReference();

app.MapGet("/api/databases", async (SqlSchemaReader schemaReader, CancellationToken cancellationToken) =>
{
    try
    {
        return Results.Ok(await schemaReader.GetDatabaseNamesAsync(cancellationToken));
    }
    catch (SqlException exception)
    {
        return Results.Problem(
            title: "Could not list SQL Server databases.",
            detail: exception.Message,
            statusCode: StatusCodes.Status503ServiceUnavailable);
    }
    catch (InvalidOperationException exception)
    {
        return Results.Problem(
            title: "SQL Server configuration is invalid.",
            detail: exception.Message,
            statusCode: StatusCodes.Status500InternalServerError);
    }
})
.WithName("GetDatabases")
.WithTags("Databases");

app.MapGet("/api/databases/{databaseName}/tables", GetTables)
    .WithName("GetTablesByDatabase")
    .WithTags("Tables");

app.MapPost("/api/code-generation", async (
    GenerateCodeRequest request,
    SqlSchemaReader schemaReader,
    CSharpCodeGenerator codeGenerator,
    CancellationToken cancellationToken) =>
{
    string validationError = CSharpCodeGenerator.ValidateRequest(request);
    if (validationError.Length > 0)
    {
        return Results.ValidationProblem(new Dictionary<string, string[]>
        {
            ["request"] = [validationError]
        });
    }

    try
    {
        var schemas = new List<(TableGenerationRequest Request, TableSchema Schema)>();
        foreach (TableGenerationRequest table in request.Tables!)
        {
            string schemaName = string.IsNullOrWhiteSpace(table.Schema) ? "dbo" : table.Schema;
            schemas.Add((
                table,
                await schemaReader.GetTableSchemaAsync(
                    request.DatabaseName!,
                    schemaName,
                    table.TableName!,
                    cancellationToken)));
        }

        byte[] archive = codeGenerator.CreateArchive(schemas);
        string fileName = $"{MakeFileName(request.DatabaseName!)}-generated-code.zip";
        return Results.File(archive, "application/zip", fileName);
    }
    catch (TableNotFoundException exception)
    {
        return Results.NotFound(new { error = exception.Message });
    }
    catch (NotSupportedException exception)
    {
        return Results.BadRequest(new { error = exception.Message });
    }
    catch (InvalidOperationException exception)
    {
        return Results.BadRequest(new { error = exception.Message });
    }
    catch (SqlException exception)
    {
        return Results.Problem(
            title: "Could not read the requested SQL Server schema.",
            detail: exception.Message,
            statusCode: StatusCodes.Status503ServiceUnavailable);
    }
})
.WithName("GenerateCode")
.WithTags("Code Generation");

app.MapFallbackToFile("index.html");

app.Run();

static async Task<IResult> GetTables(
    string? databaseName,
    SqlSchemaReader schemaReader,
    CancellationToken cancellationToken)
{
    if (string.IsNullOrWhiteSpace(databaseName) || databaseName.Length > 128)
    {
        return Results.ValidationProblem(new Dictionary<string, string[]>
        {
            ["databaseName"] = ["A databaseName between 1 and 128 characters is required."]
        });
    }

    try
    {
        return Results.Ok(await schemaReader.GetTableNamesAsync(databaseName, cancellationToken));
    }
    catch (SqlException exception)
    {
        return Results.Problem(
            title: $"Could not list tables in database '{databaseName}'.",
            detail: exception.Message,
            statusCode: StatusCodes.Status503ServiceUnavailable);
    }
    catch (InvalidOperationException exception)
    {
        return Results.Problem(
            title: "SQL Server configuration is invalid.",
            detail: exception.Message,
            statusCode: StatusCodes.Status500InternalServerError);
    }
}

static string MakeFileName(string value)
{
    char[] invalidCharacters = Path.GetInvalidFileNameChars();
    string safeName = new(value.Select(character => invalidCharacters.Contains(character) ? '_' : character).ToArray());
    return string.IsNullOrWhiteSpace(safeName) ? "database" : safeName;
}

public partial class Program { }
