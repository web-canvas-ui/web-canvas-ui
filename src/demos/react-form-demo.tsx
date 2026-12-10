import { StrictMode, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
    Button,
    Canvas,
    Checkbox,
    Form,
    FormItem,
    Input,
    Radio,
    Rect,
    Switch,
    Text,
    Textarea,
    Upload,
} from '../canvas-ui/react';
import { createFormController } from '../canvas-ui/apis';
import type { FormValues } from '../canvas-ui/apis';
import '../canvas-ui/theme.css';

const initialValues: FormValues = {
    name: '',
    email: '',
    role: 'Individual',
    interests: [],
    message: '',
    notifications: false,
    agreement: [],
    attachment: [],
};

function FormDemo() {
    const [submitted, setSubmitted] = useState<FormValues | null>(null);
    const [uploadError, setUploadError] = useState('');
    const controller = useMemo(() => createFormController(), []);

    return (
        <main style={{ fontFamily: 'sans-serif', padding: 24 }}>
            <h1>Canvas UI · React Form Demo</h1>
            <p>Fill in the form and submit it. The result is displayed locally and is not sent.</p>
            <button type="button" onClick={() => controller.setFieldValue('name', 'Alice')}>
                Set example name
            </button>
            <div style={{ overflowX: 'auto' }}>
                <Canvas
                    width={680}
                    height={830}
                    ariaLabel="User information form"
                    style={{ border: '1px solid #ddd', borderRadius: 12 }}
                >
                    <Rect x={0} y={0} width={680} height={830} color="#fff" radius={12} />
                    <Text x={32} y={26} text="User information" fontSize={22} color="#222" />
                    <Text
                        x={32}
                        y={62}
                        text="Fields marked * are required"
                        fontSize={14}
                        color="#666"
                    />

                    <Form
                        initialValues={initialValues}
                        controller={controller}
                        onValuesChange={() => setSubmitted(null)}
                        onReset={() => {
                            setSubmitted(null);
                            setUploadError('');
                        }}
                        onSubmit={(values, errors) => {
                            if (errors) {
                                setSubmitted(null);
                                return;
                            }
                            setSubmitted({
                                ...values,
                                name: String(values.name).trim(),
                                email: String(values.email).trim(),
                            });
                        }}
                    >
                        <Text x={32} y={102} text="Name *" fontSize={14} />
                        <FormItem
                            x={32}
                            y={126}
                            name="name"
                            rules={[
                                { required: true, message: 'Please enter your name' },
                                {
                                    validator: async (value) =>
                                        String(value).trim().toLowerCase() === 'admin'
                                            ? 'This demo reserves the name admin'
                                            : undefined,
                                },
                            ]}
                        >
                            <Input width={300} placeholder="Enter your name" ariaLabel="Name" />
                        </FormItem>

                        <Text x={352} y={102} text="Email *" fontSize={14} />
                        <FormItem
                            x={352}
                            y={126}
                            name="email"
                            rules={[
                                { required: true, message: 'Please enter a valid email address' },
                                {
                                    pattern: /^\s*[^\s@]+@[^\s@]+\.[^\s@]+\s*$/,
                                    message: 'Please enter a valid email address',
                                },
                            ]}
                        >
                            <Input width={296} placeholder="name@example.com" ariaLabel="Email" />
                        </FormItem>

                        <Text x={32} y={200} text="Role" fontSize={14} />
                        <FormItem x={32} y={225} name="role">
                            <Radio options={['Individual', 'Team', 'Company']} />
                        </FormItem>

                        <Text x={32} y={279} text="Interests" fontSize={14} />
                        <FormItem x={32} y={304} name="interests">
                            <Checkbox options={['Components', 'Design', 'Performance']} />
                        </FormItem>

                        <Text x={32} y={358} text="Notes" fontSize={14} />
                        <FormItem x={32} y={382} name="message" errorY={94}>
                            <Textarea
                                width={616}
                                rows={4}
                                placeholder="Enter any additional information"
                                ariaLabel="Notes"
                            />
                        </FormItem>

                        <FormItem x={32} y={494} name="notifications">
                            <Switch ariaLabel="Receive update notifications" />
                        </FormItem>
                        <Text x={88} y={498} text="Receive update notifications" fontSize={14} />

                        <FormItem
                            x={32}
                            y={540}
                            name="agreement"
                            errorY={32}
                            rules={[{ required: true, message: 'Please agree to the terms' }]}
                        >
                            <Checkbox
                                options={[{ label: 'I agree to the terms *', value: 'agree' }]}
                            />
                        </FormItem>

                        <Text
                            x={32}
                            y={604}
                            text="Attachment (optional, .txt, up to 1 MB)"
                            fontSize={14}
                        />
                        <FormItem x={32} y={630} name="attachment">
                            <Upload
                                width={300}
                                accept=".txt"
                                maxSize={1024 * 1024}
                                ariaLabel="Select attachment"
                                onChange={() => setUploadError('')}
                                onReject={(files) =>
                                    setUploadError(
                                        files
                                            .map(({ file, reason }) => `${file.name}: ${reason}`)
                                            .join(', '),
                                    )
                                }
                            />
                        </FormItem>

                        <Button x={32} y={746} text="Submit" formAction="submit" />
                        <Button
                            x={168}
                            y={746}
                            text="Reset"
                            backgroundColor="#fff"
                            borderColor="#d9d9d9"
                            fontColor="#333"
                            formAction="reset"
                        />
                    </Form>
                </Canvas>
            </div>
            <div aria-live="polite">
                {uploadError && <p role="alert">{uploadError}</p>}
                {submitted && (
                    <>
                        <h2>Submission result</h2>
                        <pre>
                            {JSON.stringify(
                                {
                                    ...submitted,
                                    attachment: Array.isArray(submitted.attachment)
                                        ? submitted.attachment.map((file) =>
                                              file instanceof File ? file.name : file,
                                          )
                                        : submitted.attachment,
                                },
                                null,
                                2,
                            )}
                        </pre>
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
