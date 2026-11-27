import {
    Children,
    Fragment,
    cloneElement,
    isValidElement,
    useEffect,
    useRef,
    useState,
} from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Canvas, Group } from '../../canvas-ui/react';
import type { CanvasProps } from '../../canvas-ui/react';
import { PhysicsWorld } from './world';
import type { BodySpec, Pose } from './world';

export interface RigidBodyProps {
    x: number;
    y: number;
    width: number;
    height: number;
    type?: BodySpec['type'];
    density?: number;
    friction?: number;
    restitution?: number;
    children: ReactNode;
}

export function RigidBody(_props: RigidBodyProps): null {
    throw new Error('<RigidBody> must be a direct child of <Canvas> inside <PhysicsProvider>.');
}

interface PhysicsProviderProps {
    gravity?: readonly [number, number];
    children: ReactElement<CanvasProps>;
}

function assertBodyProps(props: RigidBodyProps): void {
    for (const [name, value] of Object.entries({
        x: props.x,
        y: props.y,
        width: props.width,
        height: props.height,
        density: props.density ?? 1,
        friction: props.friction ?? 0.3,
        restitution: props.restitution ?? 0,
    })) {
        if (!Number.isFinite(value)) throw new Error(`<RigidBody> ${name} must be finite.`);
    }
    if (props.width <= 0 || props.height <= 0) {
        throw new Error('<RigidBody> width and height must be positive.');
    }
    if ((props.density ?? 1) < 0 || (props.friction ?? 0.3) < 0 || (props.restitution ?? 0) < 0) {
        throw new Error('<RigidBody> density, friction, and restitution must be non-negative.');
    }
}

function mapBodies(
    children: ReactNode,
    poses: Record<string, Pose>,
    specs: BodySpec[],
    prefix = '',
): ReactNode {
    return Children.toArray(children).map((child, index) => {
        if (!isValidElement(child)) return child;
        const id = `${prefix}/${child.key ?? index}`;
        if (child.type === Fragment) {
            const props = child.props as { children?: ReactNode };
            return <Fragment key={id}>{mapBodies(props.children, poses, specs, id)}</Fragment>;
        }
        if (child.type !== RigidBody) return child;
        const props = child.props as RigidBodyProps;
        assertBodyProps(props);
        const spec: BodySpec = {
            id,
            x: props.x,
            y: props.y,
            width: props.width,
            height: props.height,
            type: props.type ?? 'dynamic',
            density: props.density ?? 1,
            friction: props.friction ?? 0.3,
            restitution: props.restitution ?? 0,
        };
        specs.push(spec);
        const pose = poses[id] ?? { x: spec.x, y: spec.y, rotation: 0 };
        return (
            <Group key={id} x={pose.x} y={pose.y} rotation={pose.rotation}>
                <Group x={-spec.width / 2} y={-spec.height / 2}>
                    {props.children}
                </Group>
            </Group>
        );
    });
}

export function PhysicsProvider({ gravity = [0, 10], children }: PhysicsProviderProps) {
    if (!isValidElement(children) || children.type !== Canvas) {
        throw new Error('<PhysicsProvider> requires a single direct <Canvas> child.');
    }
    if (!Number.isFinite(gravity[0]) || !Number.isFinite(gravity[1])) {
        throw new Error('<PhysicsProvider> gravity must contain two finite numbers.');
    }
    const [poses, setPoses] = useState<Record<string, Pose>>({});
    const worldRef = useRef<PhysicsWorld | null>(null);
    const specs: BodySpec[] = [];
    const renderedChildren = mapBodies(children.props.children as ReactNode, poses, specs);
    const specsJson = JSON.stringify(specs);
    const [gravityX, gravityY] = gravity;

    useEffect(() => {
        const world = new PhysicsWorld([gravityX, gravityY]);
        worldRef.current = world;
        let frame = 0;
        let last: number | undefined;
        let accumulator = 0;
        const tick = (time: number) => {
            if (last !== undefined) {
                accumulator += Math.min((time - last) / 1000, 0.1);
                let stepped = false;
                while (accumulator >= 1 / 60) {
                    world.step(1 / 60);
                    accumulator -= 1 / 60;
                    stepped = true;
                }
                if (stepped) setPoses(world.poses());
            }
            last = time;
            frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => {
            cancelAnimationFrame(frame);
            worldRef.current = null;
        };
    }, []);

    useEffect(() => {
        worldRef.current?.setGravity([gravityX, gravityY]);
    }, [gravityX, gravityY]);

    useEffect(() => {
        const world = worldRef.current;
        if (!world) throw new Error('Physics world was not initialized.');
        world.sync(JSON.parse(specsJson) as BodySpec[]);
        setPoses(world.poses());
    }, [specsJson]);

    return cloneElement(children, undefined, renderedChildren);
}
