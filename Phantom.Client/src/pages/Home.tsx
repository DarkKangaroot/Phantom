import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Group,
  Loader,
  MultiSelect,
  Select,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { IconAlertCircle, IconDatabase, IconDownload, IconTable } from "@tabler/icons-react";
import { AxiosError } from "axios";
import useRequest from "@/services/useRequest";

type TableInfo = {
  schemaName: string;
  tableName: string;
};

type TableOption = {
  value: string;
  label: string;
};

type TableOptionGroup = {
  group: string;
  items: TableOption[];
};

export default function Home() {
  const [databases, setDatabases] = useState<string[]>([]);
  const [selectedDatabase, setSelectedDatabase] = useState<string | null>(null);
  const [tables, setTables] = useState<TableInfo[]>([]);
  const [selectedTableKeys, setSelectedTableKeys] = useState<string[]>([]);
  const [isLoadingDatabases, setIsLoadingDatabases] = useState(true);
  const [isLoadingTables, setIsLoadingTables] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadDatabases() {
      setIsLoadingDatabases(true);
      try {
        const response = await useRequest.get<string[]>("/api/databases", { signal: controller.signal });
        setDatabases(response.data);
      } catch {
        // The shared request interceptor displays API errors.
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingDatabases(false);
        }
      }
    }

    void loadDatabases();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const databaseToLoad = selectedDatabase;
    if (!databaseToLoad) {
      return;
    }

    const controller = new AbortController();

    async function loadTables(database: string) {
      setIsLoadingTables(true);
      try {
        const databaseName = encodeURIComponent(database);
        const response = await useRequest.get<TableInfo[]>(`/api/databases/${databaseName}/tables`, {
          signal: controller.signal,
        });
        setTables(response.data);
      } catch {
        if (!controller.signal.aborted) {
          setTables([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingTables(false);
        }
      }
    }

    void loadTables(databaseToLoad);
    return () => controller.abort();
  }, [selectedDatabase]);

  const tableByKey = useMemo(
    () => new Map(tables.map((table) => [JSON.stringify([table.schemaName, table.tableName]), table])),
    [tables],
  );

  const tableOptions = useMemo(() => {
    const groups = new Map<string, TableOption[]>();
    for (const table of tables) {
      const options = groups.get(table.schemaName) ?? [];
      options.push({
        value: JSON.stringify([table.schemaName, table.tableName]),
        label: table.tableName,
      });
      groups.set(table.schemaName, options);
    }

    return Array.from(groups, ([group, items]): TableOptionGroup => ({ group, items }));
  }, [tables]);

  async function generateAndDownload() {
    if (!selectedDatabase || selectedTableKeys.length === 0) {
      return;
    }

    setIsGenerating(true);
    setGenerationError(null);
    try {
      const requestTables = selectedTableKeys.map((key) => {
        const table = tableByKey.get(key);
        if (!table) {
          throw new Error("A selected table is no longer available. Refresh the table list and try again.");
        }

        return { tableName: table.tableName, schema: table.schemaName };
      });

      const response = await useRequest.post<Blob>(
        "/api/code-generation",
        { databaseName: selectedDatabase, tables: requestTables },
        { responseType: "blob" },
      );

      const archive = response.data;
      const objectUrl = URL.createObjectURL(archive);
      const link = document.createElement("a");
      const safeDatabaseName = Array.from(selectedDatabase, (character) =>
        character.charCodeAt(0) < 32 || '<>:"/\\|?*'.includes(character) ? "_" : character,
      ).join("");
      const contentDisposition = response.headers["content-disposition"];
      const serverFilename = contentDisposition?.match(/filename="?([^";]+)"?/i)?.[1];
      link.href = objectUrl;
      link.download = serverFilename ?? `${safeDatabaseName}-generated-code.zip`;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (error) {
      if (!(error instanceof AxiosError)) {
        setGenerationError(error instanceof Error ? error.message : "Code generation failed.");
      }
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <Stack gap="lg">
      <div>
        <Title order={2}>MS-SQL Table to C# Code Generator</Title>
        <Text c="dimmed" mt={4}>
          Choose a database, select the tables to generate, and download the source files as a ZIP.
        </Text>
      </div>

      <Card withBorder radius="md" padding="lg">
        <Stack gap="md">
          <Select
            label="Database"
            placeholder={isLoadingDatabases ? "Loading databases..." : "Select a database"}
            leftSection={<IconDatabase size={16} />}
            data={databases}
            value={selectedDatabase}
            onChange={(databaseName) => {
              setSelectedDatabase(databaseName);
              setSelectedTableKeys([]);
              setTables([]);
              setGenerationError(null);
            }}
            searchable
            nothingFoundMessage="No databases found"
            disabled={isLoadingDatabases || databases.length === 0}
            rightSection={isLoadingDatabases ? <Loader size="xs" /> : undefined}
          />

          {selectedDatabase && (
            <>
              <MultiSelect
                label="Tables"
                description="Search and select one or more tables. Tables are grouped by schema."
                placeholder={
                  isLoadingTables
                    ? "Loading tables..."
                    : tables.length > 0
                      ? "Search tables..."
                      : "No tables found"
                }
                leftSection={<IconTable size={16} />}
                data={tableOptions}
                value={selectedTableKeys}
                onChange={(values) => {
                  setSelectedTableKeys(values);
                  setGenerationError(null);
                }}
                searchable
                clearable
                hidePickedOptions
                maxDropdownHeight={320}
                nothingFoundMessage="No matching tables"
                disabled={isLoadingTables || tables.length === 0}
                rightSection={isLoadingTables ? <Loader size="xs" /> : undefined}
              />

              <Group justify="space-between" align="center">
                <Text size="sm" c="dimmed">
                  {isLoadingTables
                    ? "Loading tables..."
                    : `${tables.length} ${tables.length === 1 ? "table" : "tables"} available; ${selectedTableKeys.length} selected`}
                </Text>
                <Group gap="xs">
                  <Button
                    variant="subtle"
                    size="xs"
                    disabled={isLoadingTables || tables.length === 0}
                    onClick={() => setSelectedTableKeys(Array.from(tableByKey.keys()))}
                  >
                    Select all
                  </Button>
                  <Button
                    variant="subtle"
                    size="xs"
                    disabled={selectedTableKeys.length === 0}
                    onClick={() => setSelectedTableKeys([])}
                  >
                    Clear
                  </Button>
                </Group>
              </Group>

              {generationError && (
                <Alert color="red" icon={<IconAlertCircle size={18} />} title="Code generation failed">
                  {generationError}
                </Alert>
              )}

              <Group justify="flex-end">
                <Button
                  leftSection={<IconDownload size={16} />}
                  loading={isGenerating}
                  disabled={isLoadingTables || selectedTableKeys.length === 0}
                  onClick={() => void generateAndDownload()}
                >
                  Generate and download ZIP
                </Button>
              </Group>
            </>
          )}
        </Stack>
      </Card>
    </Stack>
  );
}
