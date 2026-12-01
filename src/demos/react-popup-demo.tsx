import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
    Button,
    Canvas,
    Input,
    Popover,
    PopoverContent,
    Rect,
    ScrollView,
    Text,
    Tooltip,
} from '../canvas-ui/react';
import './index.css';

function PopupDemo() {
    const [status, setStatus] = useState('Ready');
    return (
        <main style={{ padding: 24, fontFamily: 'sans-serif' }}>
            <h1>Tooltip and Popover</h1>
            <p>Hover or focus the tooltip. Click or hover the popover triggers.</p>
            <p aria-live="polite">{status}</p>
            <Canvas width={640} height={420} ariaLabel="Popup demo">
                <Rect width={640} height={420} color="#f5f7fb" />
                <Tooltip x={30} y={80} text="Helpful information about this action.">
                    <Button width={140} text="Tooltip" />
                </Tooltip>
                <Popover x={220} y={80}>
                    <Button width={140} text="Click popover" />
                    <PopoverContent width={220} height={116}>
                        <Text x={12} y={12} text="Interactive content" />
                        <Input x={12} y={30} width={190} placeholder="Popup input" />
                        <Button
                            x={12}
                            y={72}
                            width={110}
                            height={30}
                            text="Confirm"
                            onClick={() => setStatus('Confirmed')}
                        />
                    </PopoverContent>
                </Popover>
                <Popover x={430} y={80} trigger="hover">
                    <Button width={140} text="Hover popover" />
                    <PopoverContent width={180} height={80}>
                        <Text x={12} y={14} text="Move into the popup" />
                        <Button
                            x={12}
                            y={38}
                            width={120}
                            height={30}
                            text="Action"
                            onClick={() => setStatus('Action clicked')}
                        />
                    </PopoverContent>
                </Popover>
                <Input x={210} y={150} width={200} placeholder="Behind popup" />
                <Text x={30} y={235} text="The popup can extend outside the ScrollView." />
                <ScrollView x={30} y={260} width={220} height={90}>
                    <Rect width={220} height={90} color="#e8eef8" />
                    <Popover x={10} y={48}>
                        <Button width={140} height={30} text="Open in scroll view" />
                        <PopoverContent width={200} height={80}>
                            <Text x={12} y={14} text="Outside the viewport" />
                            <Input x={12} y={36} width={170} placeholder="Scroll popup input" />
                        </PopoverContent>
                    </Popover>
                </ScrollView>
            </Canvas>
        </main>
    );
}

const root = document.getElementById('root');
if (!root) throw new Error('Popup demo root is missing.');
createRoot(root).render(<PopupDemo />);
