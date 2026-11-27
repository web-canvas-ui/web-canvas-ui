import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, Rect, Text,Button } from '../canvas-ui/react';
import { PhysicsProvider, RigidBody } from './physics/react';
import './index.css';

function PhysicsDemo() {
    return (
        <main style={{ padding: 24, fontFamily: 'sans-serif' }}>
            <h1>Canvas UI + Box2D physics</h1>
            <p>Rectangles fall and collide using Planck, a JavaScript port of Box2D.</p>
            <PhysicsProvider gravity={[0, 10]}>
                <Canvas
                    width={800}
                    height={600}
                    ariaLabel="Falling boxes physics demo"
                    style={{ border: '1px solid #dce4ef', background: '#f5f8fc' }}
                >
                    <Text x={20} y={28} text="Physics runs independently of the Canvas engine" />
                    <RigidBody x={400} y={580} width={800} height={40} type="static">
                        <Rect width={800} height={40} color="#334155" />
                    </RigidBody>
                    <RigidBody x={355} y={80} width={70} height={70} friction={0.5}>
                        <Text text="组内文字组内文字组内文字组内文字" width={70} />
                    </RigidBody>
                    <RigidBody x={390} y={5} width={50} height={50} restitution={0.2}>
                        <Button width={50} height={50} text={'按钮'} />
                    </RigidBody>
                    <RigidBody x={440} y={-65} width={60} height={60}>
                        <Rect width={60} height={60} color="#38a169" />
                    </RigidBody>
                </Canvas>
            </PhysicsProvider>
        </main>
    );
}

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <PhysicsDemo />
    </StrictMode>,
);
