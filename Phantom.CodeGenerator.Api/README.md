# Phantom Code Generator API

A minimal .NET API that reads SQL Server table metadata and returns generated C# source files as a ZIP download. It does not require installing the stored procedure from `SqlTableToC#Model.sql`.

The API targets .NET 11 and requires the .NET 11 SDK/runtime.

## Configuration

Edit `appsettings.json` or provide the equivalent `ConnectionStrings` values through environment variables:

- `Server`: SQL Server host/instance.
- `UserId` and `Password`: both set for SQL authentication; leave both blank for Windows authentication.
- `ConnectionTimeout`: connection timeout in seconds.
- `Database`: retained for application-specific configuration; the database selected in the generation request is used for schema reads.

The API connects to `master` to list online user databases and connects to the requested database to read table metadata. Do not commit real credentials.

## Endpoints

### `GET /api/databases`

Returns online user database names.

### `GET /api/databases/YourDatabase/tables`

Returns user table names and schemas from the selected database.

### `POST /api/code-generation`

Returns a ZIP download containing an entity, create/update request and empty FluentValidation validator, repository interface and implementation, entity configuration, DbSet partial, service interface and implementation, and minimal API endpoint for each requested table.

```json
{
  "databaseName": "YourDatabase",
  "tables": [
    {
      "tableName": "Groups",
      "schema": "dbo"
    }
  ]
}
```

Only the table name is required for each item; the schema is optional and defaults to `dbo`. Names are derived from the table name (`GroupsEntity`, `CreateOrUpdateGroupsRequest`, `GroupsRepository`, and `GroupsService`). Generated filenames use those derived names, including `GroupsEndpoint.cs` and `GroupsValidator.cs`. The create/update request contains writable columns only (excluding primary-key, identity, and computed columns). Every selected table must have exactly one primary-key column. SQL types that do not have a supported C# mapping are reported as a `400 Bad Request`. Generated code uses the namespaces and shared application types from the existing SQL generator (for example `PagedResult`, `IUnitOfWork`, and `IEndpoint`).

The generated DbSet file declares `ApplicationDbContext` as `partial`; merge it into the existing context or mark that context `partial`. Generated endpoints use FluentValidation for create/update requests; add the FluentValidation package to the target project and register the generated validators with dependency injection. They also use the existing authorization and `"authenticated"` rate-limit conventions, so register that policy and your endpoint discovery mechanism in the target project. The route group remains `/&lt;you-endopoint-name&gt;` and the tag remains `&lt;your-tag&gt;`, matching the SQL generator placeholders, until you replace them for the target API. Generated paging interfaces and repositories also retain `// ADD YOUR FILTER` and generated endpoints retain `// Modify the request parameter that suits you` as customization markers.

## Run

From this directory:

```powershell
dotnet run
```

When launched with the Development profile in Visual Studio, the browser opens Scalar at `/scalar/v1`. The OpenAPI document and Scalar reference are enabled only in Development.

## Publish profiles

Two Visual Studio folder-publish profiles are available under `Properties/PublishProfiles`. In Visual Studio, select the corresponding profile in the API project's **Publish** page and click **Publish**.

From the workspace root, you can run the same profiles from the command line:

```powershell
dotnet publish .\Phantom.CodeGenerator.Api\Phantom.CodeGenerator.Api.csproj -c Release -p:PublishProfile=FolderProfile
```

**Profile 1: `FolderProfile` — API and client.** This runs `npm ci` and `npm run build` in `Phantom.Client`, then copies the client assets into `wwwroot`. Node.js/npm must be installed on the publishing machine.

```powershell
dotnet publish .\Phantom.CodeGenerator.Api\Phantom.CodeGenerator.Api.csproj -c Release -p:PublishProfile=FolderProfile1
```

**Profile 2: `FolderProfile1` — backend only.** This sets `BuildClient` to `false`, so the client build and copy target is skipped.

Both profiles currently publish to `D:\Published\Phantom`. Profile 1 deletes existing files; Profile 2 does not, so previously published client files can remain in the destination after a backend-only publish. Use a separate destination for Profile 2 or remove the old `wwwroot` contents when a backend-only output is needed.

When publishing the API and client together, ASP.NET serves the SPA and API from the same origin, so leave `VITE_API_BASE_URL` unset unless you intentionally host the API separately.
