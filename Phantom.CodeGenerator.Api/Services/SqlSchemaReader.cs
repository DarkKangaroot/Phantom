using Dapper;
using Microsoft.Data.SqlClient;

namespace Phantom.CodeGenerator.Api.Services;

public sealed class SqlSchemaReader(SqlConnectionFactory connectionFactory)
{
    public async Task<IReadOnlyList<string>> GetDatabaseNamesAsync(CancellationToken cancellationToken)
    {
        await using SqlConnection connection = connectionFactory.Create();
        IEnumerable<string> databases = await connection.QueryAsync<string>(new CommandDefinition("""
            SELECT name
            FROM sys.databases
            WHERE database_id > 4 AND state = 0
            ORDER BY name;
            """, cancellationToken: cancellationToken));

        return databases.AsList();
    }

    public async Task<IReadOnlyList<TableNameInfo>> GetTableNamesAsync(
        string databaseName,
        CancellationToken cancellationToken)
    {
        await using SqlConnection connection = connectionFactory.Create(databaseName);
        IEnumerable<TableNameInfo> tables = await connection.QueryAsync<TableNameInfo>(new CommandDefinition("""
            SELECT
                s.name AS SchemaName,
                t.name AS TableName
            FROM sys.tables AS t
            INNER JOIN sys.schemas AS s ON s.schema_id = t.schema_id
            WHERE t.is_ms_shipped = 0
            ORDER BY s.name, t.name;
            """, cancellationToken: cancellationToken));

        return tables.AsList();
    }

    public async Task<TableSchema> GetTableSchemaAsync(
        string databaseName,
        string schemaName,
        string tableName,
        CancellationToken cancellationToken)
    {
        await using SqlConnection connection = connectionFactory.Create(databaseName);
        IEnumerable<ColumnSchema> result = await connection.QueryAsync<ColumnSchema>(new CommandDefinition("""
            SELECT
                c.name AS Name,
                TYPE_NAME(c.system_type_id) AS DataType,
                c.is_nullable AS IsNullable,
                c.is_identity AS IsIdentity,
                c.is_computed AS IsComputed,
                CONVERT(bit, CASE WHEN pk.column_id IS NULL THEN 0 ELSE 1 END) AS IsPrimaryKey
            FROM sys.tables AS t
            INNER JOIN sys.schemas AS s ON s.schema_id = t.schema_id
            INNER JOIN sys.columns AS c ON c.object_id = t.object_id
            LEFT JOIN
            (
                SELECT ic.object_id, ic.column_id
                FROM sys.indexes AS i
                INNER JOIN sys.index_columns AS ic
                    ON ic.object_id = i.object_id AND ic.index_id = i.index_id
                WHERE i.is_primary_key = 1 AND ic.key_ordinal > 0
            ) AS pk ON pk.object_id = c.object_id AND pk.column_id = c.column_id
            WHERE s.name = @schema AND t.name = @table
            ORDER BY c.column_id;
            """,
            new { schema = schemaName, table = tableName },
            cancellationToken: cancellationToken));
        List<ColumnSchema> columns = result.AsList();

        if (columns.Count == 0)
            throw new TableNotFoundException(schemaName, tableName, databaseName);

        int primaryKeyCount = columns.Count(column => column.IsPrimaryKey);
        if (primaryKeyCount != 1)
            throw new InvalidOperationException(
                $"Table [{schemaName}].[{tableName}] must have exactly one primary-key column; found {primaryKeyCount}.");

        return new TableSchema(schemaName, tableName, columns);
    }
}

public sealed record TableNameInfo(string SchemaName, string TableName);

public sealed record TableSchema(string SchemaName, string TableName, IReadOnlyList<ColumnSchema> Columns);

public sealed record ColumnSchema(
    string Name,
    string DataType,
    bool IsNullable,
    bool IsIdentity,
    bool IsComputed,
    bool IsPrimaryKey);

public sealed class TableNotFoundException(string schema, string table, string database)
    : Exception($"Table [{schema}].[{table}] was not found in database [{database}].");
