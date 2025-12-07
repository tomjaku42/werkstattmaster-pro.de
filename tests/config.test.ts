
import { defineConfig } from 'vite';
import { expect, test } from 'vitest';

test('should have GEMINI_API_KEY defined', () => {
  const config = defineConfig({
    define: {
      'process.env.GEMINI_API_KEY': JSON.stringify(process.env.GEMINI_API_KEY),
    },
  });

  expect(config.define['process.env.GEMINI_API_KEY']).toBeDefined();
});
