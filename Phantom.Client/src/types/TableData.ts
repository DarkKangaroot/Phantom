export type TableData<T> = {
    data: T[],
    totalData: number,
    totalPages: number,
    page?: number,
    pageSize?: number,
}