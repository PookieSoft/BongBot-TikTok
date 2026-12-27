import esbuild from 'esbuild';

const isLib = process.argv.includes('--lib');

const SHARED_OPTIONS = {
    bundle: true,
    platform: 'node',
    target: 'esnext',
    format: 'esm',
    outdir: 'dist',
    sourcemap: true,
    keepNames: true,
};

const standaloneBuildOptions = {
    ...SHARED_OPTIONS,
    entryPoints: ['src/standalone.ts'],
    external: ['node:*'],
    banner: {
        js: 'import { createRequire } from "module"; import { fileURLToPath } from "url"; import { dirname } from "path"; const require = createRequire(import.meta.url); const __filename = fileURLToPath(import.meta.url); const __dirname = dirname(__filename);',
    },
    minify: true,
};

const libBuildOptions = {
    ...SHARED_OPTIONS,
    entryPoints: ['src/index.ts'],
    external: ['node:*', 'discord.js'],
    // bundled CommonJS (in bongbot-core) calls require(), which ES modules lack
    banner: { js: 'import { createRequire } from "module"; const require = createRequire(import.meta.url);' },
};

await esbuild.build(isLib ? libBuildOptions : standaloneBuildOptions);
console.log('Build complete!');
