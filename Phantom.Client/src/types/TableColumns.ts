export type TableColumn<T = any> = {
    prop: string;
    label: string;
    width?: string;
    render?: (row: T) => React.ReactNode;
}
