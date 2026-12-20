import { defineConfig } from 'vitest/config';

// Les tests concernent src/engine/ (logique pure, aucun DOM) : environnement Node.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    passWithNoTests: true,
  },
});
