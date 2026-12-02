import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';

export default tseslint.config(
  { ignores: ['dist/**', 'node_modules/**', 'coverage/**', '.nyc_output/**', 'examples/**'] },
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['src/**/*.ts', 'test/**/*.ts'],
    languageOptions: {
      globals: { ...globals.node },
    },
    rules: {
      // the FSM API is intentionally dynamic: transition names, state names and
      // plugin hooks come from user configuration and cannot be statically typed
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', caughtErrors: 'none' }],
    },
  },
  {
    // tests intentionally rethrow assertion-scoped errors with friendly messages
    files: ['test/**/*.ts'],
    rules: {
      'preserve-caught-error': 'off',
    },
  },
);
