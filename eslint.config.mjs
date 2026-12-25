import unusedImports from 'eslint-plugin-unused-imports';
import eslintConfigPrettier from 'eslint-config-prettier';
import parser from 'vue-eslint-parser';
import pluginVue from 'eslint-plugin-vue';

export default [
  {
    ignores: [
      './.nuxt/**',
      './graphql/codegen/*',
      './coverage/*',
      './tests/unit/test.spec.example.js'
    ]
  },
  ...pluginVue.configs['flat/recommended'],
  {
    plugins: {
      'unused-imports': unusedImports
    },

    languageOptions: {
      parser: parser,
      ecmaVersion: 'latest',
      sourceType: 'module',

      parserOptions: {
        parser: '@typescript-eslint/parser'
      }
    },

    rules: {
      'unused-imports/no-unused-imports': 'error',
      'vue/multi-word-component-names': 0
    },

    files: ['**/*.ts', '**/*.js', '**/*.vue']
  },
  eslintConfigPrettier
];
