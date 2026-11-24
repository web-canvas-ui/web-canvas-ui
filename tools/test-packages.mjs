import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname, '..');
const require = createRequire(join(root, 'tools', 'angular-build', 'package.json'));
const frameworks = ['react', 'vue', 'svelte', 'angular'];
for (const framework of frameworks) {
    const directory = join(root, 'dist', 'packages', framework);
    const manifest = JSON.parse(readFileSync(join(directory, 'package.json'), 'utf8'));
    const result = JSON.parse(
        execFileSync(
            process.execPath,
            [process.env.npm_execpath, 'pack', '--dry-run', '--json', directory],
            {
                cwd: root,
                encoding: 'utf8',
            },
        ),
    )[0];
    const files = new Set(result.files.map((file) => file.path));
    assert.equal(result.name, `@web-canvas-ui/${framework}`);
    assert(![...files].some((file) => file.includes('__tests__/')), `${framework} includes tests`);
    for (const entry of [
        manifest.types,
        manifest.exports['.'].default ?? manifest.exports['.'].import,
        manifest.exports['./theme.css'],
    ]) {
        assert(files.has(entry.replace(/^\.\//, '')), `${framework}: missing ${entry}`);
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

for (const framework of ['react', 'vue']) {
    const entry = join(root, 'dist', 'packages', framework, 'index.js');
    const exports = await import(pathToFileURL(entry));
    assert(exports.Canvas && exports.Video, `${framework}: missing public exports`);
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
console.log('All four packages passed npm pack and entry checks; Angular 17 linking passed.');
