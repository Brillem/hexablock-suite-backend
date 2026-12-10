import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    coverage: {
      include: ['src/**/*.ts'],
      // Runtime entrypoints and the PostgreSQL pool are exercised outside unit coverage.
      exclude: [
        'src/main.ts',
        'src/infrastructure/database/migrate.ts',
        'src/infrastructure/database/seed.ts',
        'src/infrastructure/database/PostgresDatabaseClient.ts',
      ],
    },
  },
});
