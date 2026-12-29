import tailwindcss from '@tailwindcss/vite'
import { devtools } from '@tanstack/devtools-vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import { defineConfig } from 'vite-plus'
import { voidPlugin } from 'void'

const config = defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [voidPlugin(), devtools(), tailwindcss(), tanstackStart(), viteReact()],
  server: {
    host: true,
    port: 5959,
    strictPort: true,
  },
  lint: {
    plugins: ['react', 'typescript'],
    categories: { correctness: 'error' },
    ignorePatterns: ['src/routeTree.gen.ts'],
  },
  fmt: {
    semi: false,
    singleQuote: true,
    jsxSingleQuote: true,
    sortImports: true,
    sortPackageJson: {
      sortScripts: true,
    },
    sortTailwindcss: {
      functions: ['clsx', 'cn', 'cva', 'tw'],
    },
    ignorePatterns: ['src/routeTree.gen.ts', 'db/migrations'],
  },
})

export default config
