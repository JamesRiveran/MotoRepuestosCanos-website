import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/**
 * Módulos de negocio (screaming architecture). Si se agrega uno, se agrega aquí.
 */
const BUSINESS_MODULES = [
  'home',
  'about',
  'contact',
  'catalog',
  'product-detail',
  'cart',
  'quote',
  'admin-auth',
  'admin-products',
  'admin-access',
];

/** Un módulo solo se consume por su API pública (`@/modulo`), nunca por sus carpetas internas. */
const noDeepModuleImports = {
  group: BUSINESS_MODULES.map((m) => `@/${m}/*`),
  message:
    'Importa otro módulo solo desde su index.ts (por ejemplo, "@/catalog"). Dentro del mismo módulo usa rutas relativas.',
};

const supabaseImports = {
  group: ['@supabase/*', '@/shared/supabase', '@/shared/supabase/*'],
  message: 'Solo los services/ hablan con Supabase.',
};

const servicesImports = {
  group: ['**/services', '**/services/*'],
  message: 'Los componentes y el modelo no usan services/; la orquestación vive en hooks/.',
};

export default tseslint.config(
  {
    ignores: [
      'dist',
      'coverage',
      'playwright-report',
      'test-results',
      'node_modules',
      'docs',
      'src/shared/supabase/database.types.ts',
    ],
  },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: { ecmaVersion: 2022, globals: globals.browser },
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', ignoreRestSiblings: true },
      ],
      'no-restricted-imports': ['error', { patterns: [noDeepModuleImports] }],
    },
  },
  // components/: solo presentación
  {
    files: ['src/*/components/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [noDeepModuleImports, supabaseImports, servicesImports] },
      ],
    },
  },
  // model/: reglas puras, sin React ni Supabase
  {
    files: ['src/*/model/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'react', message: 'model/ no depende de React.' },
            { name: 'react-dom', message: 'model/ no depende de React.' },
          ],
          patterns: [noDeepModuleImports, supabaseImports, servicesImports],
        },
      ],
    },
  },
  // services/: acceso a datos, sin React
  {
    files: ['src/*/services/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [{ name: 'react', message: 'services/ no depende de React.' }],
          patterns: [noDeepModuleImports],
        },
      ],
    },
  },
  // shared/: nunca depende de un módulo de negocio
  {
    files: ['src/shared/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: BUSINESS_MODULES.flatMap((m) => [`@/${m}`, `@/${m}/*`]),
              message: 'shared/ no puede depender de módulos de negocio.',
            },
          ],
        },
      ],
    },
  },
  // Pruebas
  {
    files: ['**/*.test.{ts,tsx}', 'src/test/**'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },
  // Scripts de la máquina (carga del inventario) y pruebas de punta a punta: Node, nunca el navegador
  {
    files: ['scripts/**/*.ts', 'e2e/**/*.ts'],
    languageOptions: { globals: globals.node },
  },
  // Las pruebas E2E toman test y expect de e2e/support/test.ts (simula las fuentes en local)
  {
    files: ['e2e/**/*.spec.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@playwright/test',
              importNames: ['test', 'expect'],
              message: 'Importa test y expect desde ./support/test.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['*.config.{js,ts}'],
    languageOptions: { globals: globals.node },
  },
  prettier,
);
