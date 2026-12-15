import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath } from 'node:url'

/* The test files that bound a time read from the wall clock. They run in a project of their own, one
   file at a time and after every other file has ended, so the load of the parallel pool does not decide
   their bound. A file that fakes its clock whole reads no wall time and stays in the pool. */
const timed = ['src/verbs/__tests__/open.test.ts', 'src/controls/core/__tests__/markdownBlocks.test.ts']

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    exclude: ['**/node_modules/**'],
    /* The DOM tests that draw a long list take a few seconds on an idle machine, and the default of five
       seconds leaves them no room on a shared runner. */
    testTimeout: 20000,
    /* Node 26 has web storage of its own, on by default, and its localStorage reads as undefined with no
       storage file given. vitest leaves a global that is already there, so jsdom's store never reaches a
       test. This turns Node's off in the workers; Node 24 takes the flag and has nothing to turn off.
       src/__tests__/storage-environment.test.ts holds the result. */
    execArgv: ['--no-experimental-webstorage'],
    projects: [
      { extends: true, test: { name: 'pool', exclude: timed } },
      { extends: true, test: { name: 'timed', include: timed, fileParallelism: false, sequence: { groupOrder: 1 } } },
    ],
  },
})
