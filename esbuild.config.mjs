import esbuild from 'esbuild';

const isWatch = process.argv.includes('--watch');
const isLib = process.argv.includes('--lib');

const standaloneBuildOptions = {
    entryPoints: ['src/standalone.ts'],
    bundle: true,
    platform: 'node',
    target: 'esnext',
    format: 'esm',
    outdir: 'dist',
    external: ['node:*'],
    banner: {
        js: 'import { createRequire } from "module"; import { fileURLToPath } from "url"; import { dirname } from "path"; const require = createRequire(import.meta.url); const __filename = fileURLToPath(import.meta.url); const __dirname = dirname(__filename);',
    },
    minify: true,
    sourcemap: true,
    keepNames: true,
    sourcesContent: true,
};

const libBuildOptions = {
    entryPoints: ['src/index.ts'],
    bundle: true,
    platform: 'node',
    target: 'esnext',
    format: 'esm',
    outdir: 'dist',
    external: ['node:*', 'discord.js'],
    minify: false,
    sourcemap: true,
    keepNames: true,
    // bundled CommonJS (in bongbot-core) calls require(), which ES modules lack
    banner: { js: 'import { createRequire } from "module"; const require = createRequire(import.meta.url);' },
};

const buildOptions = isLib ? libBuildOptions : standaloneBuildOptions;

if (isWatch) {
    const ctx = await esbuild.context(buildOptions);
    await ctx.watch();
    console.log('Watching for changes...');
} else {
    await esbuild.build(buildOptions);
    console.log('Build complete!');
}
