import { defineConfig } from 'vite';

export default defineConfig({
    publicDir: false,
    build: {
        outDir: '../../dist/packages/react-native',
        emptyOutDir: false,
        lib: {
            entry: '../../src/canvas-ui/react-native/index.tsx',
            formats: ['es', 'cjs'],
            fileName: (format) => (format === 'cjs' ? 'index.native.cjs' : 'index.js'),
        },
        rollupOptions: {
            external: [
                'react',
                'react-native',
                'react-native-webgpu',
                'react-native-video',
                '@react-native-documents/picker',
            ],
        },
    },
});
