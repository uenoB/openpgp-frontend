import { readFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { type UserConfig, type TsdownPlugin, defineConfig } from 'tsdown'
import * as lightningcss from 'lightningcss'
import solid from 'unplugin-solid/rolldown'

const banner = (dir: string): string =>
  `/*! openpgp-frontend-${dir}, Copyright (C) Katsuhiro Ueno, MIT license */`

const solidLicense = readFileSync('solid/node_modules/solid-js/LICENSE', 'utf8')
const preactLicense = readFileSync('preact/node_modules/preact/LICENSE', 'utf8')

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

const link = async (
  dir: string,
  pkgName: string,
  mjsRelPath: string
): Promise<{
  href: string
  integrity: string
}> => {
  const baseURL = new URL('.', import.meta.url)
  const pkgURL = new URL(`${dir}/node_modules/${pkgName}/`, baseURL)
  const mjsURL = new URL(mjsRelPath, pkgURL)
  const jsonURL = new URL('package.json', pkgURL)
  const packageJsonSrc = await readFile(jsonURL, 'utf8')
  const packageJson = JSON.parse(packageJsonSrc) as { version: string }
  const mjs = await readFile(mjsURL)
  const version = packageJson.version
  const cdn = new URL(`https://unpkg.com/${pkgName}@${version}/`)
  const href = '../..' + new URL(mjsRelPath, cdn).pathname
  const hash = createHash('sha384').update(mjs).digest('base64')
  const integrity = `sha384-${hash}`
  return { href, integrity }
}

const indexHtml = async (dir: string): Promise<string> => {
  const lib = await link(dir, 'openpgp', 'dist/lightweight/openpgp.min.mjs')
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>openpgp-frontend-${dir}</title>
<script type="importmap">
${JSON.stringify({ imports: { openpgp: lib.href } })}
</script>
<link rel="modulepreload" href="${lib.href}" integrity="${lib.integrity}" />
<link rel="stylesheet" href="index.min.css" />
<link rel="stylesheet" href="theme.min.css" />
</head>
<body style="margin: 0; padding: 0">
<script type="module">
import { render } from "./index.min.js";render(document.body)
</script>
</body>
</html>`
}

const buildHtml = (props: { dir: string; output: string }): TsdownPlugin => ({
  name: 'build-html',
  async generateBundle() {
    this.emitFile({
      type: 'asset',
      fileName: props.output,
      source: await indexHtml(props.dir)
    })
  }
})

const preactConfig: UserConfig = {
  root: 'preact/src',
  entry: 'preact/src/index.tsx',
  outDir: 'preact/dist',
  tsconfig: 'preact/tsconfig.json',
  deps: { neverBundle: true },
  minify: { mangle: false, codegen: { removeWhitespace: false } },
  sourcemap: true,
  outputOptions: {
    banner: banner('preact'),
    sourcemapExcludeSources: true
  },
  outExtensions: () => ({ js: '.jsx' }),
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
  outputOptions: {
    banner: banner('solid'),
    sourcemapExcludeSources: true
  },
  outExtensions: () => ({ js: '.jsx' }),
  dts: true
}

export default defineConfig([
  preactConfig,
  {
    ...preactConfig,
    tsconfig: 'preact/tsconfig.build.json',
    deps: { onlyBundle: ['preact'], neverBundle: ['openpgp'] },
    outputOptions: {
      banner: `${banner('preact')}/*! preact\n${preactLicense}*/`,
      sourcemapExcludeSources: true
    },
    outExtensions: () => ({ js: '.min.js', dts: '.min.d.ts' }),
    platform: 'browser',
    dts: false,
    minify: true,
    plugins: [
      buildCss({
        dir: 'preact',
        minify: false,
        input: 'styles/index.css',
        output: 'index.css'
      }),
      buildCss({
        dir: 'preact',
        minify: true,
        input: 'styles/index.css',
        output: 'index.min.css'
      }),
      buildCss({
        dir: 'preact',
        minify: true,
        input: 'styles/theme.css',
        output: 'theme.min.css'
      }),
      buildHtml({ dir: 'preact', output: 'index.html' })
    ]
  },
  solidConfig,
  {
    ...solidConfig,
    tsconfig: 'preact/tsconfig.build.json',
    deps: {
      onlyBundle: ['solid-js', '@solidjs/signals', '@solidjs/web'],
      neverBundle: ['openpgp']
    },
    outputOptions: {
      banner: `${banner('solid')}/*! solid-js\n${solidLicense}*/`,
      sourcemapExcludeSources: true
    },
    outExtensions: () => ({ js: '.min.js', dts: '.min.d.ts' }),
    platform: 'browser',
    dts: false,
    minify: true,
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
        minify: true,
        input: 'styles/index.css',
        output: 'index.min.css'
      }),
      buildCss({
        dir: 'solid',
        minify: true,
        input: 'styles/theme.css',
        output: 'theme.min.css'
      }),
      buildHtml({ dir: 'solid', output: 'index.html' })
    ]
  }
])
