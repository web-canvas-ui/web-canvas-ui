import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { delimiter, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import process from 'node:process';
import { pathToFileURL } from 'node:url';
import { runInNewContext, Script } from 'node:vm';
import { compileScript, parse } from '@vue/compiler-sfc';
import ts from 'typescript';
import { build, transformWithOxc } from 'vite';
import { dirname } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const require = createRequire(join(root, 'tools', 'angular-build', 'package.json'));
const frameworks = ['react', 'vue', 'svelte', 'angular', 'uniapp'];
const glassComponents = [
    'GlassButton',
    'GlassTabs',
    'GlassCard',
    'GlassSlider',
    'GlassSwitch',
    'GlassRadio',
    'GlassCheckbox',
    'GlassInput',
];
const npmExecPath = process.env.npm_execpath;
const npmCli =
    npmExecPath && /(?:^|[\\/])npm-cli\.js$/i.test(npmExecPath)
        ? resolve(npmExecPath)
        : process.env.PATH.split(delimiter)
              .map((directory) =>
                  process.platform === 'win32'
                      ? join(directory, 'node_modules', 'npm', 'bin', 'npm-cli.js')
                      : join(directory, 'npm'),
              )
              .find((path) => existsSync(path));
if (!npmCli) throw new Error('Could not locate the npm CLI to inspect package contents.');

for (const framework of frameworks) {
    const directory = join(root, 'dist', 'packages', framework);
    const manifest = JSON.parse(readFileSync(join(directory, 'package.json'), 'utf8'));
    const packDestination = mkdtempSync(join(tmpdir(), 'web-canvas-ui-packages-'));
    let result;
    try {
        result = JSON.parse(
            execFileSync(
                process.execPath,
                [
                    npmCli,
                    'pack',
                    '--dry-run',
                    '--json',
                    '--pack-destination',
                    packDestination,
                    directory,
                ],
                {
                    cwd: packDestination,
                    encoding: 'utf8',
                },
            ),
        )[0];
    } finally {
        rmSync(packDestination, { recursive: true, force: true });
    }
    const files = new Set(result.files.map((file) => file.path));
    assert.equal(result.name, `@web-canvas-ui/${framework}`);
    assert(files.has('README.md'), `${framework}: missing README`);
    if (framework === 'uniapp') {
        assert.deepEqual(manifest.peerDependencies, { vue: '>=3.0.0' });
        assert(manifest.keywords.includes('uni-app-x'), 'uniapp: missing uni-app-x keyword');
        for (const file of [
            'uniapp/WCanvas.uvue',
            'uniapp/NativeDatePicker.uvue',
            'uniapp/runtime.js',
            'uniapp/runtime.d.ts',
            'types/uniapp/WCanvas.uvue.d.ts',
            'types/uniapp/apis.d.ts',
        ]) {
            assert(files.has(file), `uniapp: missing ${file}`);
        }
        assert.equal(manifest.exports['./WCanvas.uvue'].default, './uniapp/WCanvas.uvue');
        assert.equal(manifest.exports['./WCanvas.uvue'].types, './types/uniapp/WCanvas.uvue.d.ts');
        assert(
            !files.has('worker/client.js') && !files.has('types/worker/client.d.ts'),
            'uniapp: includes browser Worker adapter files',
        );
    }
    const buttonTypes =
        framework === 'svelte'
            ? 'glass-components/GlassButton/glass-button.d.ts'
            : 'types/glass-components/GlassButton/glass-button.d.ts';
    assert(files.has(buttonTypes), `${framework}: missing GlassButton types`);
    for (const glassComponent of glassComponents) {
        const folder =
            glassComponent === 'GlassRadio' || glassComponent === 'GlassCheckbox'
                ? 'GlassChoice'
                : glassComponent;
        const source =
            framework === 'svelte'
                ? `glass-components/${folder}/index.d.ts`
                : `types/glass-components/${folder}/index.d.ts`;
        assert(files.has(source), `${framework}: missing ${glassComponent} types`);
        if (framework === 'svelte') {
            const wrapper = `svelte/${glassComponent}.svelte.d.ts`;
            assert(files.has(wrapper), `svelte: missing ${glassComponent} wrapper`);
        }
    }
    assert(![...files].some((file) => file.includes('__tests__/')), `${framework} includes tests`);
    for (const entry of [
        manifest.types,
        manifest.exports['.'].default ?? manifest.exports['.'].import,
        manifest.exports['./theme.css'],
    ]) {
        assert(files.has(entry.replace(/^\.\//, '')), `${framework}: missing ${entry}`);
    }
    if (framework === 'svelte') {
        assert(files.has('worker/client.js'), 'svelte: missing Worker client');
        assert(files.has('worker/runtime.js'), 'svelte: missing Worker runtime');
        const client = readFileSync(join(directory, 'worker', 'client.js'), 'utf8');
        assert(
            client.includes("new URL('./runtime.js', import.meta.url)"),
            'svelte: Worker entry does not reference the packaged runtime',
        );
    } else if (framework === 'angular') {
        const entry = readFileSync(join(directory, 'index.js'), 'utf8');
        assert.doesNotMatch(entry, /\bimport\s*\.\s*meta\b/, `${framework}: contains import.meta`);
        assert.match(entry, /new Blob\(/, `${framework}: missing inline Worker`);
    } else if (framework === 'uniapp') {
        const entry = [...files]
            .filter((file) => file.endsWith('.js'))
            .map((file) => readFileSync(join(directory, file), 'utf8'))
            .join('\n');
        for (const api of [
            'getDeviceInfo',
            'getWindowInfo',
            'getSystemInfoSync',
            'getElementById',
            'createSelectorQuery',
            'createCanvasContextAsync',
            'createVideoContext',
        ]) {
            assert.match(
                entry,
                new RegExp(`\\buni\\.${api}\\b`),
                `uniapp: ${api} cannot be injected`,
            );
        }
        assert.match(entry, /\.chooseFile\s*\(/, 'uniapp: chooseFile cannot be injected');
        assert.doesNotMatch(entry, /\bimport\s*\.\s*meta\b/, `${framework}: contains import.meta`);
        assert.doesNotMatch(
            entry,
            /\bnew Worker\b/,
            'uniapp: contains browser Worker construction',
        );
        assert.doesNotMatch(
            entry,
            /transferControlToOffscreen/,
            'uniapp: contains browser OffscreenCanvas transfer',
        );
    } else {
        const entry = readFileSync(join(directory, 'index.js'), 'utf8');
        assert.doesNotMatch(entry, /\bimport\s*\.\s*meta\b/, `${framework}: contains import.meta`);
    }
    for (const file of files) {
        if (!file.endsWith('.js')) continue;
        const source = readFileSync(join(directory, file), 'utf8');
        for (const match of source.matchAll(/(?:from\s*|import\s*)["'](\.{1,2}\/[^"']+)["']/g)) {
            const specifier = match[1];
            const target = join(dirname(file), specifier).replaceAll('\\', '/');
            const resolved = [target, `${target}.js`, `${target}/index.js`].find((candidate) =>
                files.has(candidate),
            );
            assert(resolved, `${framework}: ${file} imports unpublished ${specifier}`);
        }
    }
    for (const other of frameworks.filter((name) => name !== framework)) {
        assert(
            ![...files].some(
                (file) => file.startsWith(`${other}/`) || file.startsWith(`types/${other}/`),
            ),
            `${framework} includes the ${other} adapter`,
        );
    }
}

const reactNativeDirectory = join(root, 'dist', 'packages', 'react-native');
const reactNativeManifest = JSON.parse(
    readFileSync(join(reactNativeDirectory, 'package.json'), 'utf8'),
);
const reactNativePackDestination = mkdtempSync(
    join(tmpdir(), 'web-canvas-ui-react-native-packages-'),
);
let reactNativeResult;
try {
    reactNativeResult = JSON.parse(
        execFileSync(
            process.execPath,
            [
                npmCli,
                'pack',
                '--dry-run',
                '--json',
                '--pack-destination',
                reactNativePackDestination,
                reactNativeDirectory,
            ],
            {
                cwd: reactNativePackDestination,
                encoding: 'utf8',
            },
        ),
    )[0];
} finally {
    rmSync(reactNativePackDestination, { recursive: true, force: true });
}
const reactNativeFiles = new Set(reactNativeResult.files.map((file) => file.path));
assert.equal(reactNativeResult.name, '@web-canvas-ui/react-native');
assert(reactNativeFiles.has('README.md'), 'react-native: missing README');
assert.equal(
    readFileSync(join(reactNativeDirectory, 'README.md'), 'utf8'),
    readFileSync(join(root, 'README.md'), 'utf8'),
    'react-native: README must match the shared package README',
);
assert(reactNativeFiles.has('index.js'), 'react-native: missing JavaScript entry');
assert(reactNativeFiles.has('index.native.cjs'), 'react-native: missing Metro entry');
assert(reactNativeFiles.has('types/index.d.ts'), 'react-native: missing public type entry');
const reactNativeTypeEntry = readFileSync(
    join(reactNativeDirectory, 'types', 'index.d.ts'),
    'utf8',
);
assert(
    reactNativeTypeEntry.includes('react-native/components'),
    'react-native: public type entry does not re-export components',
);
assert(
    reactNativeFiles.has('types/src/canvas-ui/react-native/index.d.ts'),
    'react-native: missing framework implementation declarations',
);
assert.equal(reactNativeManifest.types, './types/index.d.ts');
assert.equal(reactNativeManifest.exports['.'].import, './index.js');
assert.equal(reactNativeManifest['react-native'], './index.native.cjs');
assert.equal(reactNativeManifest.exports['.']['react-native'], './index.native.cjs');
const reactNativeMetroEntry = readFileSync(join(reactNativeDirectory, 'index.native.cjs'), 'utf8');
for (const dependency of ['react-native-video', '@react-native-documents/picker']) {
    assert(
        reactNativeMetroEntry.includes(`require("${dependency}")`) ||
            reactNativeMetroEntry.includes(`require('${dependency}')`),
        `react-native: Metro entry must contain a static require for ${dependency}`,
    );
    assert(
        reactNativeManifest.peerDependencies[dependency],
        `react-native: missing ${dependency} peer`,
    );
}
assert(
    reactNativeManifest.peerDependencies['react-native-webgpu'] === '>=0.27.1',
    'react-native: missing react-native-webgpu peer dependency',
);

const uniappDirectory = join(root, 'dist', 'packages', 'uniapp');
const uniappPath = (path) => JSON.stringify(join(uniappDirectory, path).replaceAll('\\', '/'));
const uniappTypeProbe = join(uniappDirectory, '__consumer__.ts').replaceAll('\\', '/');
const uniappTypeSource = `
    import WCanvas from '@web-canvas-ui/uniapp/WCanvas.uvue';
    import { WCanvas as rootWCanvas } from '@web-canvas-ui/uniapp';
    import type { VNode } from '@web-canvas-ui/uniapp';
    import { createCarouselController } from '@web-canvas-ui/uniapp/apis';
    const nodes: VNode[] = [];
    void [WCanvas, rootWCanvas, nodes, createCarouselController];
`;
const uniappTypeOptions = {
    noEmit: true,
    strict: true,
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    paths: {
        '@web-canvas-ui/uniapp': [join(uniappDirectory, 'types/uniapp/index.d.ts')],
        '@web-canvas-ui/uniapp/WCanvas.uvue': [
            join(uniappDirectory, 'types/uniapp/WCanvas.uvue.d.ts'),
        ],
        '@web-canvas-ui/uniapp/apis': [join(uniappDirectory, 'types/uniapp/apis.d.ts')],
    },
};
const uniappTypeHost = ts.createCompilerHost(uniappTypeOptions);
const readTypeFile = uniappTypeHost.readFile.bind(uniappTypeHost);
const typeFileExists = uniappTypeHost.fileExists.bind(uniappTypeHost);
uniappTypeHost.readFile = (path) =>
    path.replaceAll('\\', '/') === uniappTypeProbe ? uniappTypeSource : readTypeFile(path);
uniappTypeHost.fileExists = (path) =>
    path.replaceAll('\\', '/') === uniappTypeProbe || typeFileExists(path);
const uniappTypeDiagnostics = ts.getPreEmitDiagnostics(
    ts.createProgram([uniappTypeProbe], uniappTypeOptions, uniappTypeHost),
);
assert.equal(
    uniappTypeDiagnostics.length,
    0,
    ts.formatDiagnosticsWithColorAndContext(uniappTypeDiagnostics, {
        getCanonicalFileName: (file) => file,
        getCurrentDirectory: () => root,
        getNewLine: () => '\n',
    }),
);
const uniappSmokeId = 'virtual:uniapp-package-smoke';
const uniappResolvedSmokeId = `\0${uniappSmokeId}`;
const uniappResult = await build({
    configFile: false,
    logLevel: 'silent',
    plugins: [
        {
            name: 'uniapp-package-smoke',
            resolveId(id) {
                if (id === uniappSmokeId) return uniappResolvedSmokeId;
            },
            load(id) {
                if (id !== uniappResolvedSmokeId) return;
                return `
                    export * from ${uniappPath('index.js')};
                    import WCanvas from ${uniappPath('uniapp/WCanvas.uvue')};
                    import { WCanvas as rootWCanvas } from ${uniappPath('index.js')};
                    import { createCarouselController, createFormController, message } from ${uniappPath('apis.js')};
                    import { uniAppMessage } from ${uniappPath('uniapp/message.js')};
                    import { bindCarouselController, isCarouselController } from ${uniappPath('components/Carousel/controller.js')};
                    import { bindFormController } from ${uniappPath('components/Form/controller.js')};
                    export function checkWCanvas() {
                        if (WCanvas !== rootWCanvas) throw new Error('WCanvas exports differ');
                        if (message !== uniAppMessage) throw new Error('uniapp message API is not shared');
                        const carousel = createCarouselController();
                        if (!isCarouselController(carousel)) throw new Error('Carousel controller is not shared');
                        let called = false;
                        bindCarouselController(carousel, { owner: 'test', previous() {}, next() { called = true; }, goTo() {} });
                        carousel.next();
                        if (!called) throw new Error('Carousel controller did not dispatch');
                        const form = createFormController();
                        bindFormController(form, {
                            owner: {}, getValues: () => ({ name: 'test' }),
                            getFieldValue: () => 'test', setFieldValue() {},
                        });
                        if (form.getFieldValue('name') !== 'test') throw new Error('Form controller is not shared');
                    }
                `;
            },
        },
        {
            name: 'compile-uniapp-components',
            async transform(source, id) {
                if (!id.endsWith('.uvue')) return;
                const { descriptor, errors } = parse(source, { filename: id });
                assert.deepEqual(errors, [], `uniapp: invalid ${id}`);
                const script = compileScript(descriptor, { id, inlineTemplate: true });
                return transformWithOxc(script.content, id, { lang: 'ts' });
            },
        },
    ],
    build: {
        write: false,
        lib: { entry: uniappSmokeId, formats: ['cjs'], fileName: () => 'index.cjs' },
        rollupOptions: { input: uniappSmokeId, external: ['vue'] },
    },
});
const uniappOutput = Array.isArray(uniappResult) ? uniappResult[0].output : uniappResult.output;
const uniappChunk = uniappOutput.find((item) => item.type === 'chunk');
assert(uniappChunk, 'uniapp: missing consumer output');
const uniappModule = { exports: {} };
new Function('module', 'exports', 'require', uniappChunk.code)(
    uniappModule,
    uniappModule.exports,
    createRequire(join(root, 'package.json')),
);
const uniappExports = uniappModule.exports;
uniappExports.checkWCanvas();
assert(uniappExports.Canvas && uniappExports.Video, 'uniapp: missing core public exports');
for (const glassComponent of glassComponents) {
    assert(uniappExports[glassComponent], `uniapp: missing ${glassComponent} export`);
}

for (const framework of ['react', 'vue']) {
    const entry = join(root, 'dist', 'packages', framework, 'index.js');
    const exports = await import(pathToFileURL(entry));
    assert(exports.Canvas && exports.Video, `${framework}: missing core public exports`);
    for (const glassComponent of glassComponents) {
        assert(exports[glassComponent], `${framework}: missing ${glassComponent} export`);
    }

    const result = await build({
        configFile: false,
        logLevel: 'silent',
        build: {
            write: false,
            lib: { entry, formats: ['cjs'], fileName: () => 'index.cjs' },
            rollupOptions: {
                external: (id) => id === 'react' || id.startsWith('react/') || id === 'vue',
            },
        },
    });
    const output = Array.isArray(result) ? result[0].output : result.output;
    const chunk = output.find((item) => item.type === 'chunk');
    assert(chunk, `${framework}: missing CommonJS consumer output`);
    new Script(chunk.code, { filename: `${framework}-consumer.cjs` });

    const blobs = [];
    const OriginalBlob = globalThis.Blob;
    const originalSelf = globalThis.self;
    try {
        globalThis.Blob = class extends OriginalBlob {
            constructor(...args) {
                super(...args);
                blobs.push(this);
            }
        };
        globalThis.self = { Blob: globalThis.Blob };
        await import(`${pathToFileURL(entry).href}?worker-test`);
    } finally {
        globalThis.Blob = OriginalBlob;
        if (originalSelf === undefined) delete globalThis.self;
        else globalThis.self = originalSelf;
    }
    assert.equal(blobs.length, 1, `${framework}: missing inline Worker`);
    const messages = [];
    const scope = {
        URL: { revokeObjectURL() {} },
        location: { href: 'blob:test' },
        postMessage: (message) => messages.push(message),
    };
    runInNewContext(await blobs[0].text(), { self: scope });
    assert.equal(typeof scope.onmessage, 'function', `${framework}: Worker did not initialize`);
    scope.onmessage({ data: { type: 'init', width: 1, height: 1, pixelRatio: 1, tree: [] } });
    assert.equal(messages[0]?.type, 'error');
}

const babel = require('@babel/core');
const linker = await import(pathToFileURL(require.resolve('@angular/compiler-cli/linker/babel')));
const angular = readFileSync(join(root, 'dist', 'packages', 'angular', 'index.js'), 'utf8');
assert(angular.includes('ɵɵngDeclareComponent'), 'Angular partial compilation is missing');
const linked = await babel.transformAsync(angular, {
    filename: 'index.js',
    configFile: false,
    babelrc: false,
    plugins: [[linker.default, { linkerJitMode: false }]],
});
assert(!linked.code.includes('ɵɵngDeclareComponent'), 'Angular component was not linked');
console.log('All six packages passed npm pack and entry checks; Angular 17 linking passed.');
