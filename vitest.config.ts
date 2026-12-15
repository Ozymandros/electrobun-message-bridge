import { defineConfig } from 'vitest/config';

const bridgeRoot = import.meta.url;

export default defineConfig({
  test: {
    environment: 'node',
    include: [
      'tests/**/*.test.ts',
      'tests/**/*.test-d.ts',
      'packages/adapter-grpc/tests/**/*.test.ts',
      'packages/adapter-named-pipe/tests/**/*.test.ts',
      'packages/adapter-stdio/tests/**/*.test.ts',
      'packages/adapter-assemblyscript/tests/**/*.test.ts',
      'packages/create-electrobun-rpc-app/tests/**/*.test.ts',
    ],
    exclude: [
      '**/node_modules/**',
      '**/dist/**',
      '**/__mocks__/**',
      'packages/plugin-speech-whisper/**',
    ],
    alias: {
      'electrobun/main': new URL('./tests/__mocks__/electrobun-main.ts', bridgeRoot).pathname,
      'electrobun/view': new URL('./tests/__mocks__/electrobun-view.ts', bridgeRoot).pathname,
      '@ozymandros/electrobun-message-bridge-adapter-assemblyscript': new URL(
        './packages/adapter-assemblyscript/src/index.ts',
        bridgeRoot,
      ).pathname,
      '@ozymandros/electrobun-message-bridge-adapter-named-pipe': new URL(
        './packages/adapter-named-pipe/src/index.ts',
        bridgeRoot,
      ).pathname,
      '@ozymandros/electrobun-message-bridge-adapter-grpc': new URL('./packages/adapter-grpc/src/index.ts', bridgeRoot).pathname,
      '@ozymandros/electrobun-message-bridge-adapter-stdio': new URL('./packages/adapter-stdio/src/index.ts', bridgeRoot).pathname,
      '@ozymandros/electrobun-message-bridge/plugins': new URL('./src/plugins.ts', bridgeRoot).pathname,
      '@ozymandros/electrobun-message-bridge/transport': new URL('./src/transport.ts', bridgeRoot).pathname,
      '@ozymandros/electrobun-message-bridge/boundary': new URL('./src/boundary.ts', bridgeRoot).pathname,
      '@ozymandros/electrobun-message-bridge': new URL('./src/index.ts', bridgeRoot).pathname,
    },
    typecheck: {
      tsconfig: './tsconfig.typecheck.json',
    },
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: [
        'src/types.ts',
        'src/electrobun.d.ts',
        'src/types/**',
        // Re-export barrels — no executable statements worth gating
        'src/index.ts',
        'src/view-entry.ts',
      ],
      reporter: ['text', 'html'],
      thresholds: {
        statements: 80,
        branches: 80,
        functions: 80,
        lines: 80,
      },
    },
  },
});