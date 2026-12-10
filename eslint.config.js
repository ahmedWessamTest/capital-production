// @ts-check
const eslint = require("@eslint/js");
const { defineConfig } = require("eslint/config");
const tseslint = require("typescript-eslint");
const angular = require("angular-eslint");

module.exports = defineConfig([
  {
    ignores: ["dist/**", ".angular/**", "node_modules/**"],
  },
  {
    files: ["**/*.ts"],
    extends: [
      eslint.configs.recommended,
      tseslint.configs.recommended,
      tseslint.configs.stylistic,
      angular.configs.tsRecommended,
    ],
    processor: angular.processInlineTemplates,
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: __dirname,
      },
    },
    rules: {
      "@angular-eslint/directive-selector": [
        "error",
        {
          type: "attribute",
          prefix: "app",
          style: "camelCase",
        },
      ],
      "@angular-eslint/component-selector": [
        "error",
        {
          type: "element",
          prefix: "app",
          style: "kebab-case",
        },
      ],

      // Performance
      "@angular-eslint/prefer-on-push-component-change-detection": "error",
      "@angular-eslint/no-pipe-impure": "error",
      "@angular-eslint/use-injectable-provided-in": "error",
      "@angular-eslint/no-implicit-take-until-destroyed": "error",

      // Modern Angular & Signals Best Practices
      "@angular-eslint/prefer-standalone": "error",
      "@angular-eslint/prefer-signals": "warn",
      "@angular-eslint/no-uncalled-signals": "error",
      "@angular-eslint/computed-must-return": "error",
      "@angular-eslint/prefer-output-readonly": "error",
      "@angular-eslint/prefer-output-emitter-ref": "error",
      "@angular-eslint/prefer-host-metadata-property": "error",
      "@angular-eslint/use-lifecycle-interface": "error",
      "@angular-eslint/no-async-lifecycle-method": "error",
      "@angular-eslint/no-lifecycle-call": "error",
      "@angular-eslint/contextual-lifecycle": "error",
      "@angular-eslint/no-global-document": "error",
      "@angular-eslint/relative-url-prefix": "error",
      "@angular-eslint/no-duplicates-in-metadata-arrays": "error",
      "@angular-eslint/no-input-rename": "error",
      "@angular-eslint/no-output-rename": "error",
      "@angular-eslint/no-output-native": "error",
      "@angular-eslint/sort-lifecycle-methods": "warn",

      // TypeScript Best Practices
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
    },
  },
  {
    files: ["**/*.html"],
    extends: [
      angular.configs.templateRecommended,
      angular.configs.templateAccessibility,
    ],
    rules: {
      "@angular-eslint/template/prefer-control-flow": "error",
      "@angular-eslint/template/use-track-by-function": "error",
      "@angular-eslint/template/prefer-self-closing-tags": "error",
      "@angular-eslint/template/no-duplicate-attributes": "error",
      "@angular-eslint/template/no-negated-async": "error",
      "@angular-eslint/template/no-empty-control-flow": "error",
      "@angular-eslint/template/prefer-at-else": "error",
      "@angular-eslint/template/prefer-at-empty": "error",
      "@angular-eslint/template/no-any": "error",
      "@angular-eslint/template/button-has-type": "warn",
      "@angular-eslint/template/prefer-ngsrc": "warn",
    },
  },
]);
