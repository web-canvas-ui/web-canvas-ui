import type { CanvasFrameHandler, MenuItemData, TableColumn } from '../canvas-ui/types';

export const dropdownOptions = [
    'Apple',
    'Banana',
    'Cherry',
    'Date',
    'Elderberry',
    'Fig',
    'Grape',
    'Honeydew',
    'Indian Fig',
    'Jackfruit',
    'Kiwi',
    'Lemon',
    'Mango',
    'Nectarine',
    'Orange',
    'Papaya',
    'Quince',
    'Raspberry',
    'Strawberry',
    'Tangerine',
    'Ugli Fruit',
    'Vanilla Bean',
    'Watermelon',
    'Xigua',
    'Yellow Passion Fruit',
    'Zucchini',
];
export const radioOptions = ['Small', 'Medium', 'Large', 'Large2', 'Large3'];
export const checkboxOptions = ['Email', 'SMS', 'SMS2', 'SMS3'];
export const glassTabs = [
    { label: '日', value: 'day' },
    { label: '周', value: 'week' },
    { label: '月', value: 'month' },
];
export const glassRadioOptions = ['单选一', '单选二', '单选三'];
export const glassCheckboxOptions = ['多选一', '多选二', '多选三'];
export const tableColumns: TableColumn[] = [
    { key: 'id', title: 'ID', width: 60, headerAlign: 'center' },
    { key: 'name', title: 'Name', width: 180 },
    { key: 'email', title: 'Email', width: 220 },
    { key: 'role', title: 'Role', width: 120, headerAlign: 'right' },
    {
        key: 'status',
        title: 'Action',
        width: 90,
        renderCell: (value, row) => ({
            type: 'group',
            props: { x: 8, y: 4 },
            children: [
                {
                    type: 'button',
                    props: {
                        width: 64,
                        height: 32,
                        text: value == null ? 'View' : String(value),
                        ariaLabel: `View user ${String(row.id)}`,
                        onClick: () => console.log('View user:', value, row),
                    },
                },
            ],
        }),
    },
];
export const tableWidth = tableColumns.reduce((width, column) => width + column.width, 56);
export const menuItems: MenuItemData[] = [
    {
        key: 'docs',
        label: '文档',
        icon: 'folder',
        children: [
            { key: 'intro', label: '简介' },
            {
                key: 'components',
                label: '组件',
                children: [{ key: 'input', label: 'Input' }],
            },
        ],
    },
    {
        key: 'sub1',
        label: 'Navigation One',
        children: [
            {
                key: 'g1',
                label: 'Item 1',
                icon: 'folder',
                children: [
                    { key: '1', label: 'Option 1' },
                    { key: '2', label: 'Option 2' },
                ],
            },
            {
                key: 'g2',
                label: 'Item 2',
                children: [
                    { key: '3', label: 'Option 3' },
                    { key: '4', label: 'Option 4' },
                ],
            },
        ],
    },
];
export const scrollbarTrackColor = {
    type: 'linear' as const,
    direction: 'vertical' as const,
    stops: [
        { offset: 0, color: '#333' },
        { offset: 1, color: '#1677ff' },
    ],
};
export const gridData = Array.from({ length: 10000 }, (_, id) => ({
    id,
    name: `Item ${id}`,
}));
const roles = ['Admin', 'User', 'Editor', 'Viewer', 'Moderator'];
const statuses = ['Active', 'Pending', 'Inactive', 'Banned'];
export const tableRows = Array.from({ length: 500 }, (_, i) => ({
    key: String(i + 1),
    id: i + 1,
    name: `User ${i + 1}`,
    email: `user${i + 1}@example.com`,
    role: roles[i % roles.length],
    status: statuses[i % statuses.length],
}));

export function drawCustom(
    ctx: CanvasRenderingContext2D,
    size: { width: number; height: number },
): void {
    ctx.strokeStyle = '#1668dc';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(size.width, size.height);
    ctx.stroke();
}

export function createPerformanceReporter(element: () => HTMLElement | null): CanvasFrameHandler {
    let lastReport = 0;
    let lastRenderId = 0;
    let durations: number[] = [];
    let ratios: number[] = [];
    let partial = 0;
    return (time, context) => {
        const stats = context.renderStats;
        if (stats?.renderId !== undefined && stats.renderId !== lastRenderId) {
            lastRenderId = stats.renderId;
            durations.push(stats.duration);
            ratios.push(stats.canvasPixels ? stats.paintPixels / stats.canvasPixels : 0);
            if (stats.mode === 'partial') partial++;
        }
        if (time - lastReport < 500) return;
        const target = element();
        if (target) {
            if (!durations.length) target.textContent = 'idle · 0 renders';
            else {
                durations.sort((a, b) => a - b);
                const average = durations.reduce((sum, item) => sum + item, 0) / durations.length;
                const p95 = durations[Math.ceil(durations.length * 0.95) - 1];
                const ratio = ratios.reduce((sum, item) => sum + item, 0) / ratios.length;
                target.textContent = `${durations.length} renders · avg ${average.toFixed(2)}ms · P95 ${p95.toFixed(2)}ms · partial ${Math.round((partial / durations.length) * 100)}% · paint ${Math.round(ratio * 100)}%`;
            }
        }
        lastReport = time;
        durations = [];
        ratios = [];
        partial = 0;
    };
}
