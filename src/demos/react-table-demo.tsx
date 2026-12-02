import { StrictMode, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, Table } from '../canvas-ui/react';
import type { TableColumn, TableRow } from '../canvas-ui/react';
import './index.css';

const TOTAL_ROWS = 500;

const COLUMNS: TableColumn[] = [
    { key: 'id', title: 'ID', width: 60 },
    { key: 'name', title: 'Name', width: 180 },
    { key: 'email', title: 'Email', width: 220 },
    { key: 'role', title: 'Role', width: 120 },
    { key: 'status', title: 'Status', width: 100 },
];

const ROLES = ['Admin', 'User', 'Editor', 'Viewer', 'Moderator'];
const STATUSES = ['Active', 'Pending', 'Inactive', 'Banned'];

function generateData(count: number): TableRow[] {
    return Array.from({ length: count }, (_, i) => ({
        key: String(i + 1),
        id: i + 1,
        name: `User ${i + 1}`,
        email: `user${i + 1}@example.com`,
        role: ROLES[Math.floor(Math.random() * ROLES.length)],
        status: STATUSES[Math.floor(Math.random() * STATUSES.length)],
    }));
}

function TableDemo() {
    const [data] = useState(() => generateData(TOTAL_ROWS));
    const [filter, setFilter] = useState('');
    const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
    const [borderColor, setBorderColor] = useState('#e5e7eb');
    const [borderWidth, setBorderWidth] = useState(1);
    const [showRowBorder, setShowRowBorder] = useState(false);
    const [showVerticalBorder, setShowVerticalBorder] = useState(true);

    const filteredData = useMemo(() => {
        let result = data;
        if (filter) {
            const f = filter.toLowerCase();
            result = result.filter(
                (row) =>
                    String(row.name).toLowerCase().includes(f) ||
                    String(row.email).toLowerCase().includes(f) ||
                    String(row.role).toLowerCase().includes(f) ||
                    String(row.status).toLowerCase().includes(f),
            );
        }
        return result;
    }, [data, filter]);

    const totalWidth = COLUMNS.reduce((sum, c) => sum + c.width, 0) + 56; // + selection column

    const filteredKeys = new Set(filteredData.map((row) => row.key));
    const selectedSet = new Set(selectedKeys);
    const allFilteredSelected =
        filteredData.length > 0 && filteredData.every((row) => selectedSet.has(row.key));
    const handleSelectAll = () => {
        setSelectedKeys((previous) => {
            const selected = new Set(previous);
            return filteredData.length > 0 && filteredData.every((row) => selected.has(row.key))
                ? previous.filter((key) => !filteredKeys.has(key))
                : [
                      ...previous,
                      ...filteredData.filter((row) => !selected.has(row.key)).map((row) => row.key),
                  ];
        });
    };

    return (
        <div
            style={{
                padding: 24,
                fontFamily: 'sans-serif',
                background: '#f8fafc',
                minHeight: '100vh',
            }}
        >
            <div style={{ maxWidth: totalWidth + 48, margin: '0 auto' }}>
                <h1 style={{ marginBottom: 8 }}>Canvas UI Table Component Demo</h1>
                <p style={{ color: '#64748b', marginBottom: 24 }}>
                    Built-in Table with borders, select-all checkbox, filtering, and row selection
                </p>

                <div
                    style={{
                        display: 'flex',
                        gap: 12,
                        marginBottom: 16,
                        flexWrap: 'wrap',
                        alignItems: 'center',
                    }}
                >
                    <input
                        placeholder="Search users..."
                        value={filter}
                        onChange={(event) => setFilter(event.currentTarget.value)}
                        style={{
                            width: 300,
                            padding: 8,
                            borderRadius: 6,
                            border: '1px solid #d1d5db',
                            fontSize: 14,
                        }}
                    />
                    <span style={{ color: '#6b7280', fontSize: 14 }}>
                        Showing {filteredData.length} of {TOTAL_ROWS} rows
                    </span>
                    <span style={{ color: '#9ca3af', fontSize: 12, marginLeft: 'auto' }}>
                        Selected: {selectedKeys.length}
                    </span>
                </div>

                <div
                    style={{
                        display: 'flex',
                        gap: 12,
                        marginBottom: 16,
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        padding: 12,
                        background: '#fff',
                        borderRadius: 8,
                        border: '1px solid #e5e7eb',
                    }}
                >
                    <label
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                            fontSize: 13,
                            color: '#374151',
                        }}
                    >
                        Border color:
                        <input
                            type="color"
                            value={borderColor}
                            onChange={(event) => setBorderColor(event.currentTarget.value)}
                        />
                    </label>
                    <label
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                            fontSize: 13,
                            color: '#374151',
                        }}
                    >
                        Border width:
                        <input
                            type="number"
                            min={0}
                            step="any"
                            value={borderWidth}
                            onChange={(event) => {
                                const value = event.currentTarget.valueAsNumber;
                                if (Number.isFinite(value) && value >= 0) setBorderWidth(value);
                            }}
                            style={{
                                width: 60,
                                padding: 4,
                                fontSize: 12,
                                borderRadius: 4,
                                border: '1px solid #d1d5db',
                            }}
                        />
                    </label>
                    <label
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                            fontSize: 13,
                            color: '#374151',
                        }}
                    >
                        <input
                            type="checkbox"
                            checked={showRowBorder}
                            onChange={(e) => setShowRowBorder(e.target.checked)}
                        />
                        Row borders
                    </label>
                    <label
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                            fontSize: 13,
                            color: '#374151',
                        }}
                    >
                        <input
                            type="checkbox"
                            checked={showVerticalBorder}
                            onChange={(e) => setShowVerticalBorder(e.target.checked)}
                        />
                        Vertical borders
                    </label>
                    <button
                        onClick={handleSelectAll}
                        disabled={filteredData.length === 0}
                        style={{
                            minWidth: 100,
                            height: 32,
                            fontSize: 12,
                            background: '#3b82f6',
                            color: 'white',
                            border: 0,
                            borderRadius: 4,
                        }}
                    >
                        {allFilteredSelected ? 'Deselect All' : 'Select All'}
                    </button>
                </div>

                <Canvas
                    width={totalWidth + 24}
                    height={550}
                    ariaLabel="Data table"
                    style={{
                        border: '1px solid #e5e7eb',
                        background: '#ffffff',
                        borderRadius: 8,
                        boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                    }}
                >
                    <Table
                        x={12}
                        y={12}
                        width={totalWidth}
                        height={520}
                        columns={COLUMNS}
                        rows={filteredData}
                        selectable
                        selectedRowKeys={selectedKeys}
                        onSelectionChange={setSelectedKeys}
                        rowHeight={44}
                        headerHeight={44}
                        emptyText="No matching users"
                        borderColor={borderColor}
                        borderWidth={borderWidth}
                        showRowBorder={showRowBorder}
                        showVerticalBorder={showVerticalBorder}
                    />
                </Canvas>

                <div
                    style={{
                        marginTop: 24,
                        padding: 16,
                        background: '#fff',
                        borderRadius: 8,
                        border: '1px solid #e5e7eb',
                    }}
                >
                    <h3 style={{ marginBottom: 12, fontSize: 16 }}>Features</h3>
                    <ul
                        style={{
                            margin: 0,
                            paddingLeft: 20,
                            color: '#4b5563',
                            lineHeight: 1.8,
                            fontSize: 14,
                        }}
                    >
                        <li>
                            <strong>Built-in Table component</strong> — Fixed header and scrollable
                            body
                        </li>
                        <li>
                            <strong>Select-all checkbox</strong> — Selects/deselects all filtered
                            rows, including those outside the viewport
                        </li>
                        <li>
                            <strong>Simple border control</strong> — borderColor/borderWidth +
                            showRowBorder/showVerticalBorder toggles
                        </li>
                        <li>
                            <strong>Live filtering</strong> — Search across all columns
                        </li>
                        <li>
                            <strong>Row selection</strong> — Checkbox column with multi-select
                            support
                        </li>
                        <li>
                            <strong>ScrollView clipping</strong> — All filtered rows remain mounted;
                            this table is not virtualized
                        </li>
                        <li>
                            <strong>Type-safe API</strong> — TableColumn, TableRow, TableProps
                            interfaces
                        </li>
                    </ul>
                </div>
            </div>
        </div>
    );
}

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <TableDemo />
    </StrictMode>,
);
