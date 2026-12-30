import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores(['**/dist/', '**/coverage/', '**/generated/']),
  js.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.configs.strictTypeChecked],
    languageOptions: { parserOptions: { projectService: true } },
  },
  {
    files: ['apps/web/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended],
  },
  prettier,
  {
    // Arrow functions everywhere, except in the files that shadcn/ui generates.
    ignores: ['apps/web/src/components/ui/**'],
    rules: {
      'func-style': ['error', 'expression'],
      'prefer-arrow-callback': 'error',
      'arrow-body-style': 'error',
    },
  },
  {
    // The look lives in index.css and in the shared components.
    files: ['apps/web/src/**/*.tsx'],
    ignores: ['apps/web/src/components/**'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'JSXAttribute[name.name=/^(className|style)$/]',
          message:
            'Use or extend a shared component in src/components instead of styling a page.',
        },
      ],
    },
  },
);
