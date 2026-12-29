import { type UserConfig, type TsdownPlugin, defineConfig } from 'tsdown'
import * as lightningcss from 'lightningcss'
import solid from 'unplugin-solid/rolldown'

const banner = (dir: string): string =>
  `/*! openpgp-frontend-${dir}, Copyright (C) Katsuhiro Ueno, MIT license */`

const buildCss = (props: {
  dir: string
  minify: boolean
  output: string
}): TsdownPlugin => ({
  name: 'build-css',
  generateBundle() {
    const bundled = lightningcss.bundle({
      filename: 'styles/index.css',
      minify: props.minify,
      sourceMap: true
    })
    const css = Buffer.concat([
      Buffer.from(banner(props.dir) + '\n'),
      bundled.code,
      Buffer.from(`\n/*# sourceMappingURL=${props.output}.map */\n`)
    ])
    const mapJson = Buffer.from(bundled.map as Uint8Array).toString('utf8')
    const mapObj = JSON.parse(mapJson) as Record<string, unknown>
    delete mapObj['sourcesContent']
    const map = JSON.stringify(mapObj)
    this.emitFile({ type: 'asset', fileName: props.output, source: css })
    this.emitFile({
      type: 'asset',
      fileName: `${props.output}.map`,
      source: map
    })
  }
})

const preactConfig: UserConfig = {
  root: 'preact/src',
  entry: 'preact/src/index.tsx',
  outDir: 'preact/dist',
  tsconfig: 'preact/tsconfig.build.json',
  deps: { neverBundle: true },
  minify: { mangle: false, codegen: { removeWhitespace: false } },
  sourcemap: true,
  outputOptions: {
    banner: banner('preact'),
    sourcemapExcludeSources: true
  },
  outExtensions: () => ({ js: '.js' }),
  dts: true
}

const solidConfig: UserConfig = {
  root: 'solid/src',
  entry: 'solid/src/index.tsx',
  outDir: 'solid/dist',
  tsconfig: 'solid/tsconfig.build.json',
  deps: { neverBundle: true },
  minify: { mangle: false, codegen: { removeWhitespace: false } },
  sourcemap: true,
  outputOptions: {
    banner: banner('solid'),
    sourcemapExcludeSources: true
  },
  outExtensions: () => ({ js: '.js' }),
  dts: true
}

export default defineConfig([
  {
    ...preactConfig,
    plugins: [buildCss({ dir: 'preact', minify: false, output: 'index.css' })]
  },
  {
    ...preactConfig,
    outExtensions: () => ({ js: '.min.js', dts: '.min.d.ts' }),
    minify: true,
    plugins: [
      buildCss({ dir: 'preact', minify: true, output: 'index.min.css' })
    ]
  },
  {
    ...preactConfig,
    tsconfig: 'preact/tsconfig.json',
    outExtensions: () => ({ js: '.jsx' }),
    dts: false
  },
  {
    ...preactConfig,
    tsconfig: 'preact/tsconfig.json',
    outExtensions: () => ({ js: '.min.jsx' }),
    minify: true,
    dts: false
  },
  {
    ...solidConfig,
    plugins: [
      solid(),
      buildCss({ dir: 'solid', minify: false, output: 'index.css' })
    ]
  },
  {
    ...solidConfig,
    outExtensions: () => ({ js: '.min.js', dts: '.min.d.ts' }),
    minify: true,
    plugins: [
      solid(),
      buildCss({ dir: 'solid', minify: true, output: 'index.min.css' })
    ]
  },
  {
    ...solidConfig,
    tsconfig: 'solid/tsconfig.json',
    outExtensions: () => ({ js: '.jsx' }),
    dts: false
  },
  {
    ...solidConfig,
    tsconfig: 'solid/tsconfig.json',
    outExtensions: () => ({ js: '.min.jsx' }),
    minify: true,
    dts: false
  }
])
