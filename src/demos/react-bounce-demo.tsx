import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, Circle } from '../canvas-ui/react';

function BounceDemo() {
    const x = { value: 50 };
    const dir = { value: 1 };

    return (
        <div style={{ fontFamily: 'sans-serif', padding: 24, maxWidth: 720 }}>
            <h1 style={{ marginBottom: 8 }}>Canvas UI · Bouncing Ball</h1>
            <p style={{ marginTop: 0, color: '#666' }}>
                A circle moves back and forth using{' '}
            </p>
            <Canvas
                width={700}
                height={300}
                onFrame={(_time, ctx) => {
                    let next = x.value + dir.value * 2;
                    if (next > 430 || next < 50) {
                        dir.value *= -1;
                        next = x.value + dir.value * 2;
                    }
                    x.value = next;
                    ctx.setNodeTransform('ball', { x: x.value });
                }}
                style={{ border: '1px solid #ddd', borderRadius: 12, background: '#fafafa' }}
            >
                <Circle key="ball" x={50} y={150} radius={24} color="#e74c3c" />
            </Canvas>
        </div>
    );
}

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <BounceDemo />
    </StrictMode>,
);
