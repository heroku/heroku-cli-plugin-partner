import {configDefaults, coverageConfigDefaults, defineConfig} from 'vitest/config'

// Matches the shared defaults of defineHerokuVitestConfig from
// @heroku-cli/test-utils/vitest-config (test-utils 2.1+). Switch to the factory
// when this repo moves to test-utils 2.
export default defineConfig({
  test: {
    coverage: {
      exclude: [...coverageConfigDefaults.exclude, '**/*.d.ts', '**/*.test.ts', '**/*.spec.ts', '**/*types.ts'],
      include: ['src/**/*.ts'],
      provider: 'v8',
      reporter: ['text-summary', 'html', 'lcov'],
    },
    deps: {
      // tsheredoc's CJS export is `{default: fn}`. Vite's interop flattens it, but
      // src/lib/partner/upload.ts calls `tsheredoc.default` to match Node's own
      // CJS interop, so keep Node's behavior here.
      interopDefault: false,
    },
    disableConsoleIntercept: true,
    exclude: [...configDefaults.exclude, '**/dist/**', 'workflows-repo/**'],
    include: ['test/**/*.test.ts'],
    testTimeout: 60_000,
  },
})
