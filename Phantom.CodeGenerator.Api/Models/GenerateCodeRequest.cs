namespace Phantom.CodeGenerator.Api.Models;

public sealed class GenerateCodeRequest
{
    public string? DatabaseName { get; init; }
    public List<TableGenerationRequest>? Tables { get; init; }
}

public sealed class TableGenerationRequest
{
    public string? TableName { get; init; }
    public string? Schema { get; init; } = "dbo";
}
