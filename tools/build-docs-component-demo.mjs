import { lstat, mkdir, readdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { Buffer } from 'node:buffer';
import { dirname, join, resolve } from 'node:path';
import process from 'node:process';
import { build } from 'vite';

const outputDirectory = resolve('docs/assets/component-demo');
const sourcePath = resolve('src/demos/docs-component-demo.tsx');
const source = await readFile(sourcePath, 'utf8');

const switchStart = source.indexOf('    switch (component) {');
const switchEndMarker = '\n    const canvas = (';
if (switchStart === -1) throw new Error('Could not find the live component scene switch.');
const switchEndMarkerIndex = source.indexOf(switchEndMarker, switchStart);
if (switchEndMarkerIndex === -1)
    throw new Error('Could not find the live component scene switch end.');

let braceDepth = 0;
let switchEnd = -1;
for (let index = switchStart; index < switchEndMarkerIndex; index += 1) {
    if (source[index] === '{') braceDepth += 1;
    if (source[index] === '}') {
        braceDepth -= 1;
        if (braceDepth === 0) {
            switchEnd = index + 1;
            break;
        }
    }
}
if (switchEnd === -1) throw new Error('Could not parse the live component scene switch.');

const originalSwitch = source.slice(switchStart, switchEnd);
const switchLines = originalSwitch.split('\n');
const topLabelIndexes = [];
for (let index = 0; index < switchLines.length; index += 1) {
    if (/^        (case |default:)/.test(switchLines[index])) topLabelIndexes.push(index);
}

const segments = [];
for (let index = 0; index < topLabelIndexes.length; index += 1) {
    const labelIndex = topLabelIndexes[index];
    const labels = [switchLines[labelIndex]];
    let labelEnd = labelIndex;
    while (
        index + 1 < topLabelIndexes.length &&
        topLabelIndexes[index + 1] === labelEnd + 1 &&
        /^        case /.test(switchLines[topLabelIndexes[index + 1]])
    ) {
        index += 1;
        labelEnd = topLabelIndexes[index];
        labels.push(switchLines[labelEnd]);
    }
    const bodyEnd =
        index + 1 < topLabelIndexes.length ? topLabelIndexes[index + 1] : switchLines.length - 1;
    segments.push({
        labels,
        body: switchLines.slice(labelEnd + 1, bodyEnd).join('\n'),
    });
}

const components = new Set(['showcase']);
for (const segment of segments) {
    for (const label of segment.labels) {
        const match = label.match(/^        case '([^']+)':/);
        if (match) components.add(match[1]);
    }
}

const tempFiles = new Map();
try {
    await mkdir(resolve('src/demos'), { recursive: true });
    for (const component of components) {
        const matchedSegments = segments.filter((segment) =>
            segment.labels.some((label) => {
                const match = label.match(/^        case '([^']+)':/);
                return match?.[1] === component;
            }),
        );
        const defaultSegment = segments.find((segment) => segment.labels[0] === '        default:');
        const usedSegments = matchedSegments.length
            ? [...matchedSegments, defaultSegment]
            : [defaultSegment];
        const switchText =
            '    switch (component) {\n' +
            usedSegments
                .filter(Boolean)
                .map((segment) => [...segment.labels, segment.body].filter(Boolean).join('\n'))
                .join('\n') +
            '\n    }';
        const generatedSource = source.slice(0, switchStart) + switchText + source.slice(switchEnd);
        const safeName = component.replace(/[^a-zA-Z0-9_-]/g, '-');
        const tempPath = resolve(`src/demos/.docs-component-${safeName}.tsx`);
        await writeFile(tempPath, generatedSource);
        tempFiles.set(component, tempPath);
    }

    const input = Object.fromEntries(
        [...components].map((component) => [
            component.replace(/[^a-zA-Z0-9_-]/g, '-'),
            tempFiles.get(component),
        ]),
    );
    const result = await build({
        configFile: false,
        publicDir: false,
        logLevel: 'error',
        base: './',
        define: {
            'process.env.NODE_ENV': JSON.stringify('production'),
        },
        build: {
            write: false,
            minify: true,
            rollupOptions: {
                input,
                output: {
                    entryFileNames: '[name].js',
                    assetFileNames: '[name]-[hash][extname]',
                    chunkFileNames: '[name]-[hash].js',
                    manualChunks(id) {
                        if (
                            id.includes('/node_modules/react/') ||
                            id.includes('/node_modules/react-dom/') ||
                            id.includes('/node_modules/scheduler/')
                        ) {
                            return 'react-vendor';
                        }
                        if (
                            id.includes('/src/canvas-ui/engine/') ||
                            id.includes('/src/canvas-ui/worker/') ||
                            id.endsWith('/src/canvas-ui/engine.ts') ||
                            id.endsWith('/src/canvas-ui/renderer.ts') ||
                            id.endsWith('/src/canvas-ui/scene.ts') ||
                            id.endsWith('/src/canvas-ui/input-bridge.ts')
                        ) {
                            return 'canvas-engine';
                        }
                        if (id.includes('/src/canvas-ui/')) {
                            return 'canvas-components';
                        }
                    },
                },
            },
        },
    });

    const results = Array.isArray(result) ? result : [result];
    const outputs = results.flatMap((entry) => entry.output);
    if (!outputs.some((output) => output.type === 'chunk')) {
        throw new Error('Failed to build the live component demos.');
    }

    if (!process.argv.includes('--check')) {
        await mkdir(outputDirectory, { recursive: true });
        for (const existing of await readdir(outputDirectory)) {
            const existingPath = join(outputDirectory, existing);
            if ((await lstat(existingPath)).isFile()) await unlink(existingPath);
        }
    }

    for (const output of outputs) {
        const outputPath = resolve(outputDirectory, output.fileName);
        const content =
            output.type === 'chunk'
                ? `// Generated by npm run build:docs-demos; do not edit.\n${output.code}`
                : output.source;
        if (process.argv.includes('--check')) {
            const existing = await readFile(outputPath);
            const expected =
                typeof content === 'string' ? Buffer.from(content) : Buffer.from(content);
            if (!existing.equals(expected)) {
                throw new Error(
                    `Documentation component demo is out of date. Run npm run build:docs-demos.`,
                );
            }
        } else {
            await mkdir(dirname(outputPath), { recursive: true });
            await writeFile(outputPath, content);
        }
    }
} finally {
    for (const tempPath of tempFiles.values()) {
        await unlink(tempPath).catch(() => {});
    }
}
