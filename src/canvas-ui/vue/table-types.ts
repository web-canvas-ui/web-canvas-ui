import type { VNode as VueVNode } from 'vue';
import type {
    TableColumn as SharedTableColumn,
    TableCellValue,
    TableProps as SharedTableProps,
} from '../components/Table/table';

export type TableColumn<TCellOutput = VueVNode | TableCellValue> = SharedTableColumn<TCellOutput>;
export type TableProps<TCellOutput = VueVNode | TableCellValue> = SharedTableProps<TCellOutput>;
