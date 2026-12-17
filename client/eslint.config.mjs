import path from "node:path";
import { fileURLToPath } from "node:url";
import js from "@eslint/js";
import { FlatCompat } from "@eslint/eslintrc";
import angular from "angular-eslint";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const compat = new FlatCompat({
  baseDirectory: __dirname,
  recommendedConfig: js.configs.recommended,
  allConfig: js.configs.all,
});

export default [
  { ignores: ["projects/**/*"] },
  ...compat.extends("eslint:recommended", "plugin:@typescript-eslint/recommended")
    .map(config => ({ ...config, files: ["**/*.ts"] })),
  ...angular.configs.tsRecommended.map(config => ({ ...config, files: ["**/*.ts"] })),
  {
    files: ["**/*.ts"],
    processor: angular.processInlineTemplates,
    rules: {
      "@angular-eslint/directive-selector": ["error", { type: "attribute", prefix: "app", style: "camelCase" }],
      "@angular-eslint/component-selector": ["error", { type: "element", prefix: "app", style: "kebab-case" }],
      "@angular-eslint/prefer-on-push-component-change-detection": "off", // TODO: re-enable when migrating to OnPush (see issue #152)
      "no-underscore-dangle": ["error", { allow: ["_id"] }],
      "indent": ["error", 2],
      "space-before-blocks": "error",
      "no-trailing-spaces": "error",
      "brace-style": "error",
      "func-call-spacing": "error",
      "arrow-spacing": "error",
    },
  },
  ...angular.configs.templateRecommended.map(config => ({ ...config, files: ["**/*.html"] })),
  ...angular.configs.templateAccessibility.map(config => ({ ...config, files: ["**/*.html"] })),
  { files: ["**/*.html"], rules: {} },
];
