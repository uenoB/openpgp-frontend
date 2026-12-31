import { type UserConfig, type TsdownPlugin, defineConfig } from 'tsdown'
import * as lightningcss from 'lightningcss'
import solid from 'unplugin-solid/rolldown'

const banner = (dir: string): string =>
  `/*! openpgp-frontend-${dir}, Copyright (C) Katsuhiro Ueno, MIT license */`

const buildCss = (props: {
  dir: string
  minify: boolean
  input: string
  output: string
}): TsdownPlugin => ({
  name: 'build-css',
  generateBundle() {
    const bundled = lightningcss.bundle({
      filename: props.input,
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
  platform: 'neutral',
  outputOptions: {
    banner: banner('preact'),
    sourcemapExcludeSources: true
  },
  dts: true
}

const solidConfig: UserConfig = {
  root: 'solid/src',
  entry: 'solid/src/index.tsx',
  outDir: 'solid/dist',
  tsconfig: 'solid/tsconfig.json',
  deps: { neverBundle: true },
  minify: { mangle: false, codegen: { removeWhitespace: false } },
  sourcemap: true,
  platform: 'neutral',
  outputOptions: {
    banner: banner('solid'),
    sourcemapExcludeSources: true
  },
  dts: true
}

export default defineConfig([
  {
    ...preactConfig,
    plugins: [
      buildCss({
        dir: 'preact',
        minify: false,
        input: 'styles/index.css',
        output: 'index.css'
      }),
      buildCss({
        dir: 'preact',
        minify: false,
        input: 'styles/theme.css',
        output: 'theme.css'
      })
    ]
  },
  {
    ...solidConfig,
    outExtensions: () => ({ js: '.jsx' })
  },
  {
    ...solidConfig,
    dts: false,
    plugins: [
      solid(),
      buildCss({
        dir: 'solid',
        minify: false,
        input: 'styles/index.css',
        output: 'index.css'
      }),
      buildCss({
        dir: 'solid',
        minify: false,
        input: 'styles/theme.css',
        output: 'theme.css'
      })
    ]
  }
])
