import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  test: {
    environment: 'node',
    setupFiles: [fileURLToPath(new URL('../../tests/vitest-ssr-shim.ts', import.meta.url))],
    alias: {
      'electrobun/main': fileURLToPath(new URL('../../tests/__mocks__/electrobun-main.ts', import.meta.url)),
      'electrobun/view': fileURLToPath(new URL('../../tests/__mocks__/electrobun-view.ts', import.meta.url)),
      '@ozymandros/electrobun-message-bridge/plugins': fileURLToPath(new URL('../../src/plugins.ts', import.meta.url)),
      '@ozymandros/electrobun-message-bridge/transport': fileURLToPath(new URL('../../src/transport.ts', import.meta.url)),
      '@ozymandros/electrobun-message-bridge': fileURLToPath(new URL('../../src/index.ts', import.meta.url)),
    },
    typecheck: {
      tsconfig: './tsconfig.json',
    },
  },
});
