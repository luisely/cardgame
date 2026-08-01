import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config'

// Derived from the app's vite config so the @shared alias is declared in one place only.
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      // Component behaviour that only shows up at runtime — timers, effects, conditional
      // rendering — is not covered by typecheck or by inspecting the built CSS.
      environment: 'jsdom',
      root: '.',
      include: ['src/**/*.test.{ts,tsx}'],
    },
  }),
)
