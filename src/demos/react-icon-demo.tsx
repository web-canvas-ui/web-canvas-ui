import { StrictMode, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, Icon, Rect, Text } from '../canvas-ui/react';
import type { IconName } from '../canvas-ui/react';
import { ICON_NAMES } from '../canvas-ui/components/Icon/icon';
import './index.css';

const COLUMNS = 8;
const CELL_WIDTH = 80;
const CELL_HEIGHT = 72;
const PADDING = 16;
const HEADER_HEIGHT = 72;
const ICON_SIZE = 32;

function IconGallery() {
    const [variant, setVariant] = useState<'outline' | 'solid'>('outline');

    const width = PADDING * 2 + COLUMNS * CELL_WIDTH;
    const rows = Math.ceil(ICON_NAMES.length / COLUMNS);
    const height = HEADER_HEIGHT + rows * CELL_HEIGHT + PADDING;

    const cells = useMemo(
        () =>
            ICON_NAMES.map((name, index) => ({
                name,
                x: PADDING + (index % COLUMNS) * CELL_WIDTH,
                y: HEADER_HEIGHT + Math.floor(index / COLUMNS) * CELL_HEIGHT,
            })),
        [],
    );

    return (
        <div style={{ fontFamily: 'sans-serif', padding: 24, maxWidth: 900 }}>
            <h1 style={{ marginBottom: 4 }}>Canvas UI · Icon Gallery</h1>
            <p style={{ marginTop: 0, color: '#666' }}>
                All {ICON_NAMES.length} built-in icons rendered onto a single{' '}
                <code>&lt;canvas&gt;</code>.
            </p>
            <div style={{ marginBottom: 12 }}>
                <button
                    type="button"
                    onClick={() => setVariant('outline')}
                    style={{ marginRight: 8 }}
                >
                    Outline
                </button>
                <button type="button" onClick={() => setVariant('solid')}>
                    Solid
                </button>
            </div>
            <div style={{ overflowX: 'auto' }}>
                <Canvas
                    width={width}
                    height={height}
                    ariaLabel="Canvas UI icon gallery"
                    style={{ border: '1px solid #ddd', borderRadius: 12 }}
                >
                    <Rect x={0} y={0} width={width} height={height} color="#fff" radius={12} />
                    <Text
                        x={PADDING}
                        y={28}
                        fontSize={20}
                        color="#222"
                        text={`Icons · ${variant}`}
                    />
                    {cells.map(({ name, x, y }) => (
                        <Icon
                            key={name}
                            x={x + (CELL_WIDTH - ICON_SIZE) / 2}
                            y={y + 12}
                            name={name as IconName}
                            size={ICON_SIZE}
                            variant={variant}
                            color="#333"
                        />
                    ))}
                    {cells.map(({ name, x, y }) => (
                        <Text
                            key={`${name}-label`}
                            x={x + CELL_WIDTH / 2}
                            y={y + 56}
                            fontSize={9}
                            color="#666"
                            text={name}
                            textAlign="center"
                        />
                    ))}
                </Canvas>
            </div>
        </div>
    );
}

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <IconGallery />
    </StrictMode>,
);
