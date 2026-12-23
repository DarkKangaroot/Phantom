using Phantom.CodeGenerator.Api.Models;
using System.IO.Compression;
using System.Text;
using System.Text.RegularExpressions;

namespace Phantom.CodeGenerator.Api.Services;

public sealed class CSharpCodeGenerator
{
    private static readonly HashSet<string> ReservedKeywords =
    [
        "abstract", "as", "base", "bool", "break", "byte", "case", "catch", "char", "checked",
        "class", "const", "continue", "decimal", "default", "delegate", "do", "double", "else",
        "enum", "event", "explicit", "extern", "false", "finally", "fixed", "float", "for",
        "foreach", "goto", "if", "implicit", "in", "int", "interface", "internal", "is", "lock",
        "long", "namespace", "new", "null", "object", "operator", "out", "override", "params",
        "private", "protected", "public", "readonly", "ref", "return", "sbyte", "sealed", "short",
        "sizeof", "stackalloc", "static", "string", "struct", "switch", "this", "throw", "true",
        "try", "typeof", "uint", "ulong", "unchecked", "unsafe", "ushort", "using", "virtual",
        "void", "volatile", "while", "record", "required", "file", "scoped"
    ];

    public byte[] CreateArchive(IReadOnlyList<(TableGenerationRequest Request, TableSchema Schema)> tables)
    {
        using var archiveStream = new MemoryStream();
        using (var archive = new ZipArchive(archiveStream, ZipArchiveMode.Create, leaveOpen: true))
        {
            var paths = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            foreach ((TableGenerationRequest request, TableSchema schema) in tables)
            {
                GeneratedNames names = GetNames(request);
                foreach ((string path, string content) in GenerateFiles(names, schema))
                {
                    if (!paths.Add(path))
                        throw new InvalidOperationException($"More than one selected table would generate '{path}'. Select tables with unique generated names.");

                    ZipArchiveEntry entry = archive.CreateEntry(path, CompressionLevel.Fastest);
                    using Stream entryStream = entry.Open();
                    using var writer = new StreamWriter(entryStream, new UTF8Encoding(encoderShouldEmitUTF8Identifier: false));
                    writer.Write(content);
                }
            }
        }

        return archiveStream.ToArray();
    }

    public static string ValidateRequest(GenerateCodeRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.DatabaseName) || request.DatabaseName.Length > 128)
            return "databaseName is required and must not exceed 128 characters.";
        if (request.Tables is null || request.Tables.Count == 0)
            return "tables must contain at least one table.";

        foreach (TableGenerationRequest table in request.Tables)
        {
            if (string.IsNullOrWhiteSpace(table.TableName) || table.TableName.Length > 128)
                return "Every table must have a tableName between 1 and 128 characters.";
        }

        return string.Empty;
    }

    private static IEnumerable<(string Path, string Content)> GenerateFiles(GeneratedNames names, TableSchema schema)
    {
        IReadOnlyList<GeneratedColumn> columns = CreateGeneratedColumns(schema);
        GeneratedColumn primaryKey = columns.Single(column => column.Source.IsPrimaryKey);
        string keyType = GetCSharpType(primaryKey.Source);
        string dbSetName = names.Entity.EndsWith("Entity", StringComparison.Ordinal)
            ? names.Entity[..^"Entity".Length]
            : names.Entity;
        if (string.IsNullOrWhiteSpace(dbSetName))
            dbSetName = names.Entity;
        string route = ToKebabCase(dbSetName);
        string keyProperty = primaryKey.PropertyName;

        yield return ($"Entities/{names.Entity}.cs", GenerateEntity(names.Entity, columns));
        yield return ($"Request/{names.Request}.cs", GenerateCreateOrUpdateRequest(names.Request, columns));
        yield return ($"Validators/{names.BaseName}Validator.cs", GenerateValidator(names));
        yield return ($"Interfaces/I{names.Repository}.cs", GenerateRepositoryInterface(names, dbSetName, keyType));
        yield return ($"Persistence/{names.Entity}Configuration.cs", GenerateConfiguration(names.Entity, schema, columns));
        yield return ($"Persistence/{names.BaseName}DbSet.cs", GenerateDbSet(names.Entity, dbSetName));
        yield return ($"Repositories/{names.Repository}.cs", GenerateRepository(names, dbSetName, keyType, keyProperty));
        yield return ($"Interfaces/I{names.Service}.cs", GenerateServiceInterface(names, keyType));
        yield return ($"Services/{names.Service}.cs", GenerateService(names, keyType, columns));
        yield return ($"Endpoints/{names.BaseName}Endpoint.cs", GenerateEndpoint(names, dbSetName, keyType));
    }

    private static string GenerateEntity(string entityName, IReadOnlyList<GeneratedColumn> columns)
    {
        var builder = new StringBuilder()
            .AppendLine("namespace Domain.Entities;")
            .AppendLine()
            .AppendLine($"public class {entityName}")
            .AppendLine("{");

        foreach (GeneratedColumn column in columns)
        {
            string type = GetCSharpType(column.Source);
            bool isRequired =
                !column.Source.IsNullable &&
                !column.Source.IsPrimaryKey &&
                !column.Source.IsIdentity &&
                !column.Source.IsComputed &&
                type is "string" or "object";
            string initializer = isRequired ? string.Empty : GetInitializer(column.Source, type);
            builder.Append("    public ")
                .Append(isRequired ? "required " : string.Empty)
                .Append(type)
                .Append(' ')
                .Append(column.PropertyName)
                .Append(" { get; set; }")
                .Append(initializer)
                .AppendLine();
        }

        return builder.AppendLine("}").ToString();
    }

    private static string GenerateCreateOrUpdateRequest(string requestName, IReadOnlyList<GeneratedColumn> columns)
    {
        var builder = new StringBuilder()
            .AppendLine("namespace Domain.Requests;")
            .AppendLine()
            .AppendLine($"public sealed class {requestName}")
            .AppendLine("{");

        foreach (GeneratedColumn column in GetWritableColumns(columns))
        {
            string type = GetCSharpType(column.Source);
            bool isRequired = !column.Source.IsNullable && type is "string" or "object";
            string initializer = isRequired ? string.Empty : GetInitializer(column.Source, type);
            builder.Append("    public ")
                .Append(isRequired ? "required " : string.Empty)
                .Append(type)
                .Append(' ')
                .Append(column.PropertyName)
                .Append(" { get; set; }")
                .Append(initializer)
                .AppendLine();
        }

        return builder.AppendLine("}").ToString();
    }

    private static string GenerateValidator(GeneratedNames names) => $$"""
        using Domain.Requests;
        using FluentValidation;

        namespace Domain.Validators;

        public sealed class {{names.BaseName}}Validator : AbstractValidator<{{names.Request}}>
        {
            public {{names.BaseName}}Validator()
            {
            }
        }
        """;

    private static string GenerateRepositoryInterface(GeneratedNames names, string dbSetName, string keyType) => $$"""
        using Domain.Common;
        using Domain.Entities;
        using Domain.Requests;

        namespace Domain.Interfaces;

        public interface I{{names.Repository}}
        {
            Task<PagedResult<{{names.Entity}}>> GetPagedAsync(GroupFilterRequest filter, PageRequest paging, CancellationToken ct); // ADD YOUR FILTER
            Task<{{names.Entity}}?> Get{{dbSetName}}ByIdAsync({{keyType}} id, CancellationToken ct);
            Task AddAsync({{names.Entity}} entity, CancellationToken ct);
            void Update({{names.Entity}} entity);
            void Delete({{names.Entity}} entity);
        }
        """;

    private static string GenerateConfiguration(string entityName, TableSchema schema, IReadOnlyList<GeneratedColumn> columns)
    {
        var builder = new StringBuilder()
            .AppendLine("using Domain.Entities;")
            .AppendLine("using Microsoft.EntityFrameworkCore;")
            .AppendLine("using Microsoft.EntityFrameworkCore.Metadata.Builders;")
            .AppendLine()
            .AppendLine("namespace Infrastructure.Persistence.EntityConfigurations;")
            .AppendLine()
            .AppendLine($"public class {entityName}Configuration : IEntityTypeConfiguration<{entityName}>")
            .AppendLine("{")
            .AppendLine($"    public void Configure(EntityTypeBuilder<{entityName}> builder)")
            .AppendLine("    {")
            .AppendLine($"        builder.ToTable(\"{EscapeString(schema.TableName)}\", \"{EscapeString(schema.SchemaName)}\");");

        GeneratedColumn[] primaryKeys = columns.Where(column => column.Source.IsPrimaryKey).ToArray();
        builder.AppendLine($"        builder.HasKey(e => e.{primaryKeys[0].PropertyName});");

        foreach (GeneratedColumn column in columns)
        {
            if (column.Source.Name != column.PropertyName)
                builder.AppendLine($"        builder.Property(e => e.{column.PropertyName}).HasColumnName(\"{EscapeString(column.Source.Name)}\");");
            if (column.Source.IsIdentity)
                builder.AppendLine($"        builder.Property(e => e.{column.PropertyName}).UseIdentityColumn();");
            if (column.Source.IsComputed)
                builder.AppendLine($"        builder.Property(e => e.{column.PropertyName}).ValueGeneratedOnAddOrUpdate();");
        }

        return builder.AppendLine("    }").AppendLine("}").ToString();
    }

    private static string GenerateDbSet(string entityName, string dbSetName) => $$"""
        using Domain.Entities;
        using Microsoft.EntityFrameworkCore;

        namespace Infrastructure.Persistence;

        public partial class ApplicationDbContext
        {
            public DbSet<{{entityName}}> {{dbSetName}} { get; set; }
        }
        """;

    private static string GenerateRepository(GeneratedNames names, string dbSetName, string keyType, string keyProperty) => $$"""
        using Domain.Entities;
        using Domain.Interfaces;
        using Domain.Common;
        using Domain.Requests;
        using Infrastructure.Persistence;
        using Microsoft.EntityFrameworkCore;

        namespace Infrastructure.Repositories;

        public class {{names.Repository}}(ApplicationDbContext _db) : I{{names.Repository}}
        {
            public async Task<PagedResult<{{names.Entity}}>> GetPagedAsync(
                GroupFilterRequest filter,
                PageRequest paging,
                CancellationToken ct)
            {
                IQueryable<{{names.Entity}}> query = _db.{{dbSetName}}.AsNoTracking();
                // ADD YOUR FILTER
                return await query.OrderBy(x => x.{{keyProperty}}).ToPagedResultAsync(paging, ct);
            }

            public async Task<{{names.Entity}}?> Get{{dbSetName}}ByIdAsync({{keyType}} id, CancellationToken ct)
                => await _db.{{dbSetName}}.FirstOrDefaultAsync(x => x.{{keyProperty}}.Equals(id), ct);

            public async Task AddAsync({{names.Entity}} entity, CancellationToken ct)
                => await_ db.{{dbSetName}}.AddAsync(entity, ct);

            public void Update({{names.Entity}} entity) => _db.{{dbSetName}}.Update(entity);
            public void Delete({{names.Entity}} entity) => _db.{{dbSetName}}.Remove(entity);
        }
        """;

    private static string GenerateServiceInterface(GeneratedNames names, string keyType) => $$"""
        using Domain.Common;
        using Domain.Entities;
        using Domain.Requests;

        namespace Application.Interface;

        // Modify the request parameter that suits you

        public interface I{{names.Service}}
        {
            Task<PagedResult<{{names.Entity}}>> GetPagedAsync(GroupFilterRequest filter, PageRequest paging, CancellationToken ct = default);
            Task AddAsync({{names.Request}} request, CancellationToken ct = default);
            Task UpdateAsync({{keyType}} id, {{names.Request}} request, CancellationToken ct = default);
            Task DeleteAsync({{keyType}} id, CancellationToken ct = default);
        }
        """;

    private static string GenerateService(
        GeneratedNames names,
        string keyType,
        IReadOnlyList<GeneratedColumn> columns)
    {
        var builder = new StringBuilder()
            .AppendLine("using Application.Abstractions;")
            .AppendLine("using Application.Interface;")
            .AppendLine("using Domain.Common;")
            .AppendLine("using Domain.Entities;")
            .AppendLine("using Domain.Interfaces;")
            .AppendLine("using Domain.Requests;")
            .AppendLine("using Domain.Requests.Admin;")
            .AppendLine()
            .AppendLine("// Modify the request parameter that suits you")
            .AppendLine()
            .AppendLine("namespace Application.Service;")
            .AppendLine()
            .AppendLine($"public class {names.Service}(I{names.Repository} _repo, IUnitOfWork unitOfWork) : I{names.Service}")
            .AppendLine("{")
            .AppendLine($"    public Task<PagedResult<{names.Entity}>> GetPagedAsync(GroupFilterRequest filter, PageRequest paging, CancellationToken ct = default)")
            .AppendLine($"        => _repo.GetPagedAsync(filter, paging, ct);")
            .AppendLine()
            .AppendLine($"    public async Task AddAsync({names.Request} request, CancellationToken ct = default)")
            .AppendLine("    {")
            .AppendLine("        await unitOfWork.ExecuteInTransactionAsync(async () =>")
            .AppendLine("        {")
            .AppendLine($"            {names.Entity} entity = new()")
            .AppendLine("            {");

        foreach (GeneratedColumn column in GetWritableColumns(columns))
            builder.AppendLine($"                {column.PropertyName} = request.{column.PropertyName},");

        builder.AppendLine("            };")
            .AppendLine("            await _repo.AddAsync(entity, ct);");

        builder
            .AppendLine("            await unitOfWork.SaveChangesAsync(ct);")
            .AppendLine("        }, ct);")
            .AppendLine("    }")
            .AppendLine()
            .AppendLine($"    public async Task UpdateAsync({keyType} id, {names.Request} request, CancellationToken ct = default)")
            .AppendLine("    {")
            .AppendLine("        await unitOfWork.ExecuteInTransactionAsync(async () =>")
            .AppendLine("        {")
            .AppendLine($"            {names.Entity} entity = await _repo.Get{GetDbSetName(names.Entity)}ByIdAsync(id, ct)")
            .AppendLine($"                ?? throw new KeyNotFoundException(\"{GetDbSetName(names.Entity)} not found.\");");

        foreach (GeneratedColumn column in GetWritableColumns(columns))
            builder.AppendLine($"            entity.{column.PropertyName} = request.{column.PropertyName};");

        builder.AppendLine("            _repo.Update(entity);")
            .AppendLine("            await unitOfWork.SaveChangesAsync(ct);")
            .AppendLine("        }, ct);")
            .AppendLine("    }")
            .AppendLine()
            .AppendLine($"    public async Task DeleteAsync({keyType} id, CancellationToken ct = default)")
            .AppendLine("    {")
            .AppendLine("        await unitOfWork.ExecuteInTransactionAsync(async () =>")
            .AppendLine("        {")
            .AppendLine($"            {names.Entity} entity = await _repo.Get{GetDbSetName(names.Entity)}ByIdAsync(id, ct)")
            .AppendLine($"                ?? throw new KeyNotFoundException(\"{GetDbSetName(names.Entity)} not found.\");")
            .AppendLine("            _repo.Delete(entity);")
            .AppendLine("            await unitOfWork.SaveChangesAsync(ct);")
            .AppendLine("        }, ct);")
            .AppendLine("    }")
            .AppendLine("}");

        return builder.ToString();
    }

    private static string GenerateEndpoint(GeneratedNames names, string dbSetName, string keyType) => $$"""
        using Application.Interface;
        using Domain.Common;
        using Domain.Requests;
        using Domain.Requests.Admin;
        using FluentValidation;
        using FluentValidation.Results;
        using Microsoft.AspNetCore.Mvc;
        using WebApi.Abstractions;

        // Modify the request parameter that suits you

        namespace WebApi.Endpoints;

        public sealed class {{dbSetName}}Endpoint : IEndpoint
        {
            public void MapEndpoint(IEndpointRouteBuilder app)
            {
                RouteGroupBuilder group = app.MapGroup("/<you-endopoint-name>")
                    .RequireRateLimiting("authenticated")
                    .WithTags("<your-tag>");

                group.MapGet("", Get);
                group.MapPost("", Post);
                group.MapPut("/{id}", Put);
                group.MapDelete("/{id}", Delete);
            }

            private static async Task<IResult> Get(
                [FromQuery] int page,
                [FromQuery] int pageSize,
                [AsParameters] GroupFilterRequest filter,
                [FromServices] I{{names.Service}} _service,
                CancellationToken ct)
                => Results.Ok(await _service.GetPagedAsync(filter, new PageRequest(page, pageSize), ct));

            private static async Task<IResult> Post(
                [FromBody] {{names.Request}} request,
                [FromServices] IValidator<{{names.Request}}> validator,
                [FromServices] I{{names.Service}} _service,
                CancellationToken ct)
            {
                ValidationResult result = await validator.ValidateAsync(request, ct);
                if (!result.IsValid)
                    return Results.ValidationProblem(result.ToDictionary());

                await _service.AddAsync(request, ct);
                return Results.Created();
            }

            private static async Task<IResult> Put(
                [FromRoute] {{keyType}} id,
                [FromBody] {{names.Request}} request,
                [FromServices] IValidator<{{names.Request}}> validator,
                [FromServices] I{{names.Service}} _service,
                CancellationToken ct)
            {
                ValidationResult result = await validator.ValidateAsync(request, ct);
                if (!result.IsValid)
                    return Results.ValidationProblem(result.ToDictionary());

                try
                {
                    await _service.UpdateAsync(id, request, ct);
                    return Results.NoContent();
                }
                catch (KeyNotFoundException)
                {
                    return Results.NotFound();
                }
            }

            private static async Task<IResult> Delete(
                [FromRoute] {{keyType}} id,
                [FromServices] I{{names.Service}} _service,
                CancellationToken ct)
            {
                try
                {
                    await _service.DeleteAsync(id, ct);
                    return Results.NoContent();
                }
                catch (KeyNotFoundException)
                {
                    return Results.NotFound();
                }
            }
        }
        """;

    private static IReadOnlyList<GeneratedColumn> CreateGeneratedColumns(TableSchema schema)
    {
        var generated = schema.Columns
            .Select(column => new GeneratedColumn(column, SanitizeIdentifier(column.Name)))
            .ToArray();

        string? duplicate = generated
            .GroupBy(column => column.PropertyName, StringComparer.OrdinalIgnoreCase)
            .Where(group => group.Count() > 1)
            .Select(group => group.Key)
            .FirstOrDefault();
        if (duplicate is not null)
            throw new InvalidOperationException($"Multiple column names map to the C# property '{duplicate}' in [{schema.SchemaName}].[{schema.TableName}].");

        foreach (GeneratedColumn column in generated)
            _ = GetCSharpType(column.Source);

        return generated;
    }

    private static string GetCSharpType(ColumnSchema column)
    {
        string type = column.DataType.ToLowerInvariant() switch
        {
            "bigint" => "long",
            "binary" or "image" or "timestamp" or "rowversion" or "varbinary" => "byte[]",
            "bit" => "bool",
            "char" or "nchar" or "ntext" or "nvarchar" or "text" or "varchar" or "xml" => "string",
            "date" or "datetime" or "datetime2" or "smalldatetime" => "DateTime",
            "datetimeoffset" => "DateTimeOffset",
            "decimal" or "money" or "numeric" or "smallmoney" => "decimal",
            "float" => "double",
            "int" => "int",
            "real" => "float",
            "smallint" => "short",
            "sql_variant" => "object",
            "time" => "TimeSpan",
            "tinyint" => "byte",
            "uniqueidentifier" => "Guid",
            _ => throw new NotSupportedException($"SQL type '{column.DataType}' is not supported for column '{column.Name}'.")
        };

        bool nullableReference = column.IsNullable && type is "string" or "object" or "byte[]";
        bool nullableValue = column.IsNullable && type is not ("string" or "object" or "byte[]");
        return nullableReference ? $"{type}?" : nullableValue ? $"{type}?" : type;
    }

    private static string GetInitializer(ColumnSchema column, string type)
    {
        if (column.IsNullable || column.IsComputed)
            return string.Empty;
        if (type == "string" || type == "string?")
            return " = null!;";
        if (type == "byte[]")
            return " = System.Array.Empty<byte>();";
        if (type == "byte[]?")
            return " = null;";
        if (type == "object")
            return " = null!;";
        return string.Empty;
    }

    private static IEnumerable<GeneratedColumn> GetWritableColumns(IReadOnlyList<GeneratedColumn> columns) =>
        columns.Where(column =>
            !column.Source.IsPrimaryKey &&
            !column.Source.IsIdentity &&
            !column.Source.IsComputed);

    private static GeneratedNames GetNames(TableGenerationRequest request)
    {
        string baseName = SanitizeIdentifier(request.TableName!);
        return new GeneratedNames(
            baseName,
            $"{baseName}Entity",
            $"CreateOrUpdate{baseName}Request",
            $"{baseName}Repository",
            $"{baseName}Service");
    }

    private static string SanitizeIdentifier(string value)
    {
        var builder = new StringBuilder();
        bool uppercaseNext = true;
        foreach (char character in value)
        {
            if (!char.IsLetterOrDigit(character) && character != '_')
            {
                uppercaseNext = true;
                continue;
            }

            if (builder.Length == 0 && char.IsDigit(character))
                builder.Append('_');

            builder.Append(uppercaseNext ? char.ToUpperInvariant(character) : character);
            uppercaseNext = false;
        }

        string result = builder.Length == 0 ? "Column" : builder.ToString();
        return ReservedKeywords.Contains(result) ? $"@{result}" : result;
    }

    private static string GetDbSetName(string entityName) =>
        entityName.EndsWith("Entity", StringComparison.Ordinal) && entityName.Length > "Entity".Length
            ? entityName[..^"Entity".Length]
            : entityName;

    private static string ToKebabCase(string value) =>
        Regex.Replace(value, "([a-z0-9])([A-Z])", "$1-$2").ToLowerInvariant();

    private static string EscapeString(string value) => value.Replace("\\", "\\\\").Replace("\"", "\\\"");

    private sealed record GeneratedNames(string BaseName, string Entity, string Request, string Repository, string Service);
    private sealed record GeneratedColumn(ColumnSchema Source, string PropertyName);
}
