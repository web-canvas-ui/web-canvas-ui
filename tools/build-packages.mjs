import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { basename, resolve, join, relative } from 'node:path';
import process from 'node:process';
import { build } from 'vite';

const root = resolve(import.meta.dirname, '..');
const source = join(root, 'src', 'canvas-ui');
const output = join(root, 'dist', 'packages');
const angularTools = join(root, 'tools', 'angular-build');
const stage = join(angularTools, `.stage-${process.pid}`);
const rootPackage = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const frameworks = ['react', 'vue', 'svelte', 'angular', 'uniapp'];

function run(script, args, cwd = root) {
    execFileSync(process.execPath, [script, ...args], { cwd, stdio: 'inherit' });
}

function stageSource(framework) {
    const target = join(stage, framework);
    mkdirSync(target, { recursive: true });
    for (const name of [
        'canvas-handle.ts',
        'engine.ts',
        'image-assets.ts',
        'input-bridge.ts',
        'renderer.ts',
        'scene.ts',
        'types.ts',
        'video-assets.ts',
        'apis.ts',
        'components',
        'glass-components',
        'engine',
        ...(framework === 'uniapp' ? [] : ['worker']),
        'web',
        framework,
    ]) {
        cpSync(join(source, name), join(target, name), {
            recursive: true,
            filter: (path) => basename(path) !== '__tests__',
        });
    }
    if (framework === 'uniapp') {
        const uniappComponents = join(target, 'uniapp', 'components.ts');
        cpSync(join(source, 'vue', 'components.ts'), join(target, 'uniapp', 'vue-components.ts'));
        const uniappComponentSource = readFileSync(uniappComponents, 'utf8').replaceAll(
            "'../vue/components'",
            "'./vue-components'",
        );
        writeFileSync(uniappComponents, uniappComponentSource);
        cpSync(join(source, 'vue', 'compile.ts'), join(target, 'uniapp', 'compile.ts'));
        cpSync(join(source, 'vue', 'table-types.ts'), join(target, 'uniapp', 'table-types.ts'));
    }
    return target;
}

function writeConfig(path, framework, angular = false) {
    const compilerOptions = {
        target: 'ES2022',
        module: 'ESNext',
        moduleResolution: 'bundler',
        lib: ['ES2022', 'DOM'],
        strict: true,
        skipLibCheck: true,
        declaration: true,
        jsx: 'react-jsx',
        ...(angular
            ? { experimentalDecorators: true, useDefineForClassFields: false }
            : { emitDeclarationOnly: true }),
    };
    writeFileSync(
        path,
        JSON.stringify(
            {
                compilerOptions,
                ...(angular ? { angularCompilerOptions: { compilationMode: 'partial' } } : {}),
                files: [
                    `./${framework}/index.ts`,
                    framework === 'uniapp' ? './uniapp/apis.ts' : './apis.ts',
                ],
            },
            null,
            4,
        ),
    );
}

function manifest(framework) {
    const svelte = framework === 'svelte';
    const keywords =
        framework === 'uniapp'
            ? [...new Set([...rootPackage.keywords, 'uni-app', 'uni-app-x', 'uts'])]
            : rootPackage.keywords;
    const peers = {
        react: { react: '>=18.0.0' },
        vue: { vue: '>=3.0.0' },
        svelte: { svelte: '>=5.0.0' },
        angular: { '@angular/core': '>=17.0.0' },
        uniapp: { vue: '>=3.0.0' },
    };
    return {
        name: `@web-canvas-ui/${framework}`,
        version: rootPackage.version,
        description:
            framework === 'uniapp'
                ? 'Canvas UI components for uni-app x'
                : `Canvas UI components for ${framework}`,
        license: rootPackage.license,
        keywords,
        author: rootPackage.author,
        homepage: rootPackage.homepage,
        repository: {
            type: 'git',
            url: 'git+https://github.com/web-canvas-ui/web-canvas-ui.git',
        },
        type: 'module',
        ...(svelte
            ? { svelte: './svelte/index.js', types: './svelte/index.d.ts' }
            : {
                  main: './index.js',
                  module: './index.js',
                  types: './types/' + framework + '/index.d.ts',
              }),
        exports: {
            '.': svelte
                ? {
                      types: './svelte/index.d.ts',
                      svelte: './svelte/index.js',
                      default: './svelte/index.js',
                  }
                : { types: './types/' + framework + '/index.d.ts', import: './index.js' },
            './apis': {
                types: svelte
                    ? './apis.d.ts'
                    : framework === 'uniapp'
                      ? './types/uniapp/apis.d.ts'
                      : './types/apis.d.ts',
                import: './apis.js',
            },
            ...(framework === 'uniapp'
                ? {
                      './WCanvas.uvue': {
                          types: './types/uniapp/WCanvas.uvue.d.ts',
                          default: './uniapp/WCanvas.uvue',
                      },
                  }
                : {}),
            './theme.css': './theme.css',
            './package.json': './package.json',
        },
        files: [
            'index.js',
            'apis.js',
            '*.js',
            'types',
            'README.md',
            'theme.css',
            ...(svelte
                ? ['svelte', 'components', 'glass-components', 'engine', 'worker', 'web', '*.d.ts']
                : ['assets']),
            ...(framework === 'uniapp'
                ? ['uniapp', 'components', 'glass-components', 'engine', 'web', '*.d.ts']
                : []),
        ],
        sideEffects: ['*.css'],
        peerDependencies: peers[framework],
        ...(framework === 'angular' ? { dependencies: { tslib: '^2.3.0' } } : {}),
        publishConfig: { access: 'public', registry: 'https://registry.npmjs.org/' },
    };
}

function uniappEntries(directory, rootDirectory = directory) {
    return Object.fromEntries(
        readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
            const path = join(directory, entry.name);
            if (entry.isDirectory()) return Object.entries(uniappEntries(path, rootDirectory));
            if (!entry.name.endsWith('.ts') || entry.name.endsWith('.d.ts')) return [];
            return [
                [relative(rootDirectory, path).replaceAll('\\', '/').replace(/\.ts$/, ''), path],
            ];
        }),
    );
}

mkdirSync(output, { recursive: true });
mkdirSync(stage, { recursive: true });
try {
    for (const framework of frameworks) {
        const out = join(output, framework);
        rmSync(out, { recursive: true, force: true });
        const input = stageSource(framework);
        const config = join(input, 'tsconfig.json');
        const angular = framework === 'angular';
        writeConfig(config, framework, angular);
        mkdirSync(out, { recursive: true });

        if (framework === 'svelte') {
            const client = join(input, 'worker', 'client.ts');
            const clientSource = readFileSync(client, 'utf8');
            if (!clientSource.includes("new URL('./runtime.ts', import.meta.url)")) {
                throw new Error('Svelte Worker entry was not found in the staged client.');
            }
            writeFileSync(
                client,
                clientSource.replace(
                    "new URL('./runtime.ts', import.meta.url)",
                    "new URL('./runtime.js', import.meta.url)",
                ),
            );
            writeFileSync(join(input, 'package.json'), JSON.stringify(manifest(framework)));
            run(
                join(root, 'node_modules', '@sveltejs', 'package', 'svelte-package.js'),
                ['--input', input, '--output', out, '--tsconfig', config],
                input,
            );
        } else {
            const compiler = angular
                ? join(
                      angularTools,
                      'node_modules',
                      '@angular',
                      'compiler-cli',
                      'bundles',
                      'src',
                      'bin',
                      'ngc.js',
                  )
                : join(root, 'node_modules', 'typescript', 'bin', 'tsc');
            const compiled = angular ? join(stage, 'angular-compiled') : join(out, 'types');
            run(compiler, ['-p', config, '--outDir', compiled]);
            if (framework !== 'uniapp') {
                const client = angular
                    ? join(compiled, 'worker', 'client.js')
                    : join(input, 'worker', 'client.ts');
                const clientSource = readFileSync(client, 'utf8');
                const worker =
                    "new Worker(new URL('./runtime.ts', import.meta.url), { type: 'module' })";
                if (!clientSource.includes(worker)) {
                    throw new Error(
                        `${framework}: Worker entry was not found in the staged client.`,
                    );
                }
                writeFileSync(
                    client,
                    `import CanvasWorker from './runtime.ts?worker&inline';\n` +
                        clientSource.replace(worker, 'new CanvasWorker()'),
                );
            }
            const entry =
                framework === 'uniapp'
                    ? uniappEntries(input)
                    : angular
                      ? {
                            index: join(compiled, 'angular', 'index.js'),
                            apis: join(compiled, 'apis.js'),
                        }
                      : {
                            index: join(input, framework, 'index.ts'),
                            apis: join(input, 'apis.ts'),
                        };
            if (angular) {
                cpSync(join(input, 'web'), join(compiled, 'web'), { recursive: true });
                for (const name of ['runtime.ts', 'input-bridge.ts']) {
                    cpSync(join(source, 'worker', name), join(compiled, 'worker', name));
                }
            }
            await build({
                configFile: false,
                publicDir: false,
                base: './',
                build: {
                    outDir: out,
                    emptyOutDir: false,
                    lib: {
                        entry,
                        formats: ['es'],
                        fileName: (_format, entryName) => `${entryName}.js`,
                    },
                    rollupOptions: {
                        external: (id) =>
                            id === 'react' ||
                            id.startsWith('react/') ||
                            id === 'vue' ||
                            id.startsWith('@angular/') ||
                            id === 'tslib' ||
                            (framework === 'uniapp' && id.endsWith('.uvue')),
                        ...(framework === 'uniapp'
                            ? {
                                  output: {
                                      preserveModules: true,
                                      preserveModulesRoot: input,
                                      entryFileNames: '[name].js',
                                  },
                              }
                            : {}),
                    },
                },
            });
            if (framework === 'uniapp') {
                mkdirSync(join(out, 'uniapp'), { recursive: true });
                for (const name of [
                    'NativeDatePicker.uvue',
                    'NativeTextControl.uvue',
                    'NativeVideo.uvue',
                    'WCanvas.uvue',
                ]) {
                    cpSync(join(input, 'uniapp', name), join(out, 'uniapp', name));
                    cpSync(
                        join(input, 'uniapp', `${name}.d.ts`),
                        join(out, 'types', 'uniapp', `${name}.d.ts`),
                    );
                }
                cpSync(join(out, 'types'), out, { recursive: true });
                writeFileSync(join(out, 'index.js'), "export * from './uniapp/index.js';\n");
                writeFileSync(join(out, 'apis.js'), "export * from './uniapp/apis.js';\n");
            }
            if (angular) {
                cpSync(compiled, join(out, 'types'), {
                    recursive: true,
                    filter: (path) => !path.endsWith('.js'),
                });
            }
        }
        cpSync(join(source, 'theme.css'), join(out, 'theme.css'));
        cpSync(join(root, 'README.md'), join(out, 'README.md'));
        writeFileSync(
            join(out, 'package.json'),
            JSON.stringify(manifest(framework), null, 4) + '\n',
        );
    }
    const reactNativeOut = join(output, 'react-native');
    rmSync(reactNativeOut, { recursive: true, force: true });
    const reactNativePackageDir = join(root, 'tools', 'react-native-build');
    run(
        join(root, 'node_modules', 'typescript', 'bin', 'tsc'),
        ['-p', 'tsconfig.build.json'],
        reactNativePackageDir,
    );
    run(join(root, 'node_modules', 'vite', 'bin', 'vite.js'), ['build'], reactNativePackageDir);
    mkdirSync(reactNativeOut, { recursive: true });
    writeFileSync(
        join(reactNativeOut, 'types', 'index.d.ts'),
        "export { Canvas } from './src/canvas-ui/react-native/Canvas';\n" +
            "export * from './src/canvas-ui/react-native/components';\n" +
            "export type * from './src/canvas-ui/react-native/components';\n",
    );
    cpSync(join(root, 'README.md'), join(reactNativeOut, 'README.md'));
    writeFileSync(
        join(reactNativeOut, 'package.json'),
        JSON.stringify(
            {
                name: '@web-canvas-ui/react-native',
                version: rootPackage.version,
                description: 'Experimental React Native WebGPU adapter for Web Canvas UI',
                license: rootPackage.license,
                type: 'module',
                main: './index.js',
                module: './index.js',
                'react-native': './index.native.cjs',
                types: './types/index.d.ts',
                exports: {
                    '.': {
                        types: './types/index.d.ts',
                        'react-native': './index.native.cjs',
                        import: './index.js',
                    },
                    './package.json': './package.json',
                },
                files: ['index.js', 'index.native.cjs', 'types', 'README.md'],
                peerDependencies: {
                    '@react-native-documents/picker': '>=12.1.0',
                    '@webgpu/types': '>=0.1.74',
                    react: '>=19.1.0',
                    'react-native': '>=0.81.0',
                    'react-native-video': '>=6.20.0 <7',
                    'react-native-webgpu': '>=0.27.1',
                    '@react-native/new-app-screen': '0.89.0',
                    'react-native-safe-area-context': '^5.5.2',
                },
                publishConfig: {
                    access: 'public',
                    registry: 'https://registry.npmjs.org/',
                },
            },
            null,
            4,
        ) + '\n',
    );
} finally {
    rmSync(stage, { recursive: true, force: true });
}
