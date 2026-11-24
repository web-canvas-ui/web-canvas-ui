import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
    Button,
    Canvas,
    Checkbox,
    Input,
    Radio,
    Rect,
    Switch,
    Text,
    Textarea,
} from '../canvas-ui/react';
import '../canvas-ui/theme.css';

interface FormValues {
    name: string;
    email: string;
    role: string;
    interests: string[];
    message: string;
    notifications: boolean;
    agreement: string[];
}

const initialValues: FormValues = {
    name: '',
    email: '',
    role: 'Individual',
    interests: [],
    message: '',
    notifications: false,
    agreement: [],
};

function validate(values: FormValues) {
    return {
        name: values.name.trim() ? '' : 'Please enter your name',
        email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())
            ? ''
            : 'Please enter a valid email address',
        agreement: values.agreement.includes('agree') ? '' : 'Please agree to the terms',
    };
}

function FormDemo() {
    const [values, setValues] = useState(initialValues);
    const [attempted, setAttempted] = useState(false);
    const [submitted, setSubmitted] = useState<FormValues | null>(null);
    const errors = validate(values);

    function update<K extends keyof FormValues>(field: K, value: FormValues[K]) {
        setValues((current) => ({ ...current, [field]: value }));
        setSubmitted(null);
    }

    function submit() {
        setAttempted(true);
        if (Object.values(errors).some(Boolean)) return;
        setSubmitted({ ...values, name: values.name.trim(), email: values.email.trim() });
    }

    function reset() {
        setValues(initialValues);
        setAttempted(false);
        setSubmitted(null);
    }

    return (
        <main style={{ fontFamily: 'sans-serif', padding: 24 }}>
            <h1>Canvas UI · React Form Demo</h1>
            <p>Fill in the form and submit it. The result is displayed locally and is not sent.</p>
            <div style={{ overflowX: 'auto' }}>
                <Canvas
                    width={680}
                    height={694}
                    ariaLabel="User information form"
                    style={{ border: '1px solid #ddd', borderRadius: 12 }}
                >
                    <Rect x={0} y={0} width={680} height={694} color="#fff" radius={12} />
                    <Text x={32} y={26} text="User information" fontSize={22} color="#222" />
                    <Text
                        x={32}
                        y={62}
                        text="Fields marked * are required"
                        fontSize={14}
                        color="#666"
                    />

                    <Text x={32} y={102} text="Name *" fontSize={14} />
                    <Input
                        x={32}
                        y={126}
                        width={300}
                        value={values.name}
                        placeholder="Enter your name"
                        onChange={(value) => update('name', value)}
                    />
                    <Text
                        x={32}
                        y={165}
                        text={attempted ? errors.name : ''}
                        fontSize={12}
                        color="#d93025"
                    />

                    <Text x={352} y={102} text="Email *" fontSize={14} />
                    <Input
                        x={352}
                        y={126}
                        width={296}
                        value={values.email}
                        placeholder="name@example.com"
                        onChange={(value) => update('email', value)}
                    />
                    <Text
                        x={352}
                        y={165}
                        text={attempted ? errors.email : ''}
                        fontSize={12}
                        color="#d93025"
                    />

                    <Text x={32} y={200} text="Role" fontSize={14} />
                    <Radio
                        x={32}
                        y={225}
                        options={['Individual', 'Team', 'Company']}
                        value={values.role}
                        onChange={(value) => update('role', value)}
                    />

                    <Text x={32} y={279} text="Interests" fontSize={14} />
                    <Checkbox
                        x={32}
                        y={304}
                        options={['Components', 'Design', 'Performance']}
                        value={values.interests}
                        onChange={(value) => update('interests', value)}
                    />

                    <Text x={32} y={358} text="Notes" fontSize={14} />
                    <Textarea
                        x={32}
                        y={382}
                        width={616}
                        height={90}
                        value={values.message}
                        placeholder="Enter any additional information"
                        onChange={(value) => update('message', value)}
                    />

                    <Switch
                        x={32}
                        y={494}
                        checked={values.notifications}
                        onChange={(value) => update('notifications', value)}
                    />
                    <Text x={88} y={498} text="Receive update notifications" fontSize={14} />

                    <Checkbox
                        x={32}
                        y={540}
                        options={[{ label: 'I agree to the terms *', value: 'agree' }]}
                        value={values.agreement}
                        onChange={(value) => update('agreement', value)}
                    />
                    <Text
                        x={32}
                        y={572}
                        text={attempted ? errors.agreement : ''}
                        fontSize={12}
                        color="#d93025"
                    />

                    <Button x={32} y={614} text="Submit" onClick={submit} />
                    <Button
                        x={168}
                        y={614}
                        text="Reset"
                        backgroundColor="#fff"
                        borderColor="#d9d9d9"
                        fontColor="#333"
                        onClick={reset}
                    />
                </Canvas>
            </div>
            <div aria-live="polite">
                {submitted && (
                    <>
                        <h2>Submission result</h2>
                        <pre>{JSON.stringify(submitted, null, 2)}</pre>
                    </>
                )}
            </div>
        </main>
    );
}

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <FormDemo />
    </StrictMode>,
);
