# Phantom Client

React/Mantine client for the Phantom C# code generator.

## Run locally

1. Start the API from the workspace root with `dotnet run --project Phantom.CodeGenerator.Api`.
2. Start the client from this directory with `npm run dev`.
3. Open the Vite URL shown in the terminal.

The Vite development server proxies `/api` requests to the API's HTTP launch URL (`http://localhost:61144`).
For another deployment, host the client on the same origin as the API or configure the API to allow the client origin through CORS; set `VITE_API_BASE_URL` to the API's base URL before building if needed.

On the home page, choose a database, then search/select tables in the schema-grouped multi-select. Selected tables are posted together to `/api/code-generation`, and the returned ZIP is downloaded by the browser.
