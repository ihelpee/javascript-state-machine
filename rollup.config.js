import nodeResolve from '@rollup/plugin-node-resolve';
import { resolve } from 'path';
import { fileURLToPath } from 'url';
import commonjs from '@rollup/plugin-commonjs';
import json from '@rollup/plugin-json';
import typescript from '@rollup/plugin-typescript';
import terser from '@rollup/plugin-terser';

function getOutputFileName(fileName, isProd = false) {
  return isProd ? fileName.replace(/\.js$/, '.min.js') : fileName;
}

const env = process.env.NODE_ENV || 'development';
const isProd = env === 'production';
const LIB_NAME = 'StateMachine';
const ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)));

const tsPlugin = typescript({
  tsconfig: './tsconfig.json',
  include: ['src/**/*.ts'],
  exclude: ['test/**', 'examples/**', '**/*.d.ts'],
  compilerOptions: {
    allowJs: false,
    noEmit: false,
    declaration: false,
    declarationDir: null,
    outDir: null,
    module: 'esnext',
    moduleResolution: 'bundler',
  },
});

function getOutputDir(moduleFormat) {
  return `${ROOT}/dist/${moduleFormat}`;
}

const config = [
  // browser-friendly UMD build (global window.StateMachine)
  {
    input: 'src/app/index.ts',
    output: {
      name: LIB_NAME,
      file: getOutputFileName(resolve(ROOT, 'dist/umd/index.js'), isProd),
      format: 'umd',
      exports: 'default',
      sourcemap: isProd,
    },
    plugins: [
      tsPlugin,
      commonjs({ include: ['node_modules/**'] }),
      nodeResolve({ preferBuiltins: true, browser: true }),
      json(),
      isProd ? terser() : {},
    ],
  },
  // CommonJS (for Node) and ES module (for bundlers) builds
  {
    input: { index: 'src/index.ts' },
    output: [
      {
        dir: getOutputDir('cjs'),
        entryFileNames: isProd ? '[name].min.js' : '[name].js',
        format: 'cjs',
        exports: 'named',
        sourcemap: isProd,
      },
      {
        dir: getOutputDir('es'),
        entryFileNames: isProd ? '[name].min.mjs' : '[name].mjs',
        format: 'es',
        sourcemap: isProd,
      },
    ],
    plugins: [tsPlugin],
  },
];

export default config;
