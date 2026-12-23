import { Table, Stack, Select, Pagination, NumberInput   } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { useMantineTheme } from '@mantine/core';
import type { TableColumn } from "@/types/TableColumns"

type ServerSideTableProps<T> = {
    data: T[];
    columns: TableColumn<T>[];
    page: number;
    pageSize: number;
    totalRecords: number
    totalPages: number
    onPageChange: (page: number) => void
    onPageSizeChange:  (pageSize: number) => void
    pageSizes?: number[]
    withTableBorder?: boolean,
};

export default function ServerSideTable<T extends Record<string, any>>({
    data,
    columns,
    page,
    pageSize,
    totalRecords,
    totalPages,
    onPageChange,
    onPageSizeChange,
    pageSizes,
    withTableBorder
}: ServerSideTableProps<T>
) {
    const theme = useMantineTheme();
    const isSmallScreen = useMediaQuery(`(max-width: ${theme.breakpoints.sm})`);
    const pagination = (
        <div className='flex flex-wrap gap-2 items-center justify-center'>
            <span className='text-sm'>Total: {totalRecords}</span>
            <Select
                value={pageSize}
                onChange={(value) => {
                    if (value !== null) onPageSizeChange(value);
                }}
                data={
                    pageSizes ?? [10, 25, 50, 100, 200, 300, 400]
                }
            />
            <Pagination total={totalPages} value={page} onChange={onPageChange} />
            <span className='text-sm'>Go to:</span>
            <NumberInput  
                className='w-[80px]' 
                value={page}
                styles={{ input: { textAlign: 'center' } }}
                min={1}
                max={totalPages}
                hideControls
                onChange={(value) => {
                    if (typeof value === 'number') onPageChange(value);
                }}
            />
        </div>

    )
    if (isSmallScreen) {
        return (
            <Stack gap="md">
                {
                    data.map((row, index) => (
                        <Table key={index} variant="vertical" layout="fixed" withTableBorder>
                            <Table.Tbody>
                                {columns.map((column, index2) => (
                                    <Table.Tr key={index2}>
                                        <Table.Th w={140}>{column.label}</Table.Th>
                                        {/* <Table.Td className='max-w-[200] overflow-hidden text-ellipsis whitespace-nowrap'> */}
                                        <Table.Td className="break-words">
                                            {column.render ? column.render(row) : row[column.prop]}
                                        </Table.Td>
                                    </Table.Tr>
                                ))}
                            </Table.Tbody>
                        </Table>
                    ))
                }
                <div className='flex justify-center'>
                    {pagination}
                </div>
            </Stack>
        )
    }
    return (
        <>
            <Table.ScrollContainer minWidth={500}>
                 <Table highlightOnHover withTableBorder={withTableBorder} style={{ width: 'max-content', minWidth: '100%' }}>
                    <Table.Thead>
                        <Table.Tr>
                            {columns.map((column, index) => <Table.Th key={index}>{column.label}</Table.Th>)}
                        </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                        {
                            data.map((row, index) =>
                                <Table.Tr key={index}>
                                    {
                                        columns.map((column, index2) =>
                                            <Table.Td key={index2}>
                                                {column.render
                                                    ? column.render(row)
                                                    : row[column.prop]}
                                            </Table.Td>
                                        )
                                    }
                                </Table.Tr>
                            )
                        }
                    </Table.Tbody>
                </Table>
            </Table.ScrollContainer>
            <div className='flex justify-end mt-10'>
                {pagination}
            </div>

        </>
    )
}