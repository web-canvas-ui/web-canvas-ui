import type { ReactNode } from 'react';
import type {
    TableColumn as SharedTableColumn,
    TableCellValue,
    TableProps as SharedTableProps,
} from '../components/Table/table';

export type TableColumn<TCellOutput = ReactNode | TableCellValue> = SharedTableColumn<TCellOutput>;
export type TableProps<TCellOutput = ReactNode | TableCellValue> = SharedTableProps<TCellOutput>;
