import typescriptEslint from "@typescript-eslint/eslint-plugin";
import typescriptParser from "@typescript-eslint/parser";

export default [
  {
    ignores: [
      "node_modules/**",
      "dist/**",
      "dist-cjs/**",
      "coverage/**",
      "**/*.test.ts",
      "**/*.test.tsx",
      "**/*.spec.ts",
      "**/*.spec.tsx",
      "eslint.config.js",
      "vite.config.ts",
      "vitest.config.ts",
      "scripts/**",
      "tests/**",
    ],
  },
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      parser: typescriptParser,
      parserOptions: {
        ecmaVersion: "latest",
        sourceType: "module",
        project: "./tsconfig.json",
        ecmaFeatures: {
          jsx: true,
        },
      },
      // No window / document / navigator: the source runs on React Native
      // too. Platform services come from @sudobility/ui/components.
      globals: {
        console: "readonly",
      },
    },
    plugins: {
      "@typescript-eslint": typescriptEslint,
    },
    rules: {
      'react-hooks/refs': 'off',
      'react-hooks/use-memo': 'off',
      'react-hooks/incompatible-library': 'off',
      'react-hooks/globals': 'off',
      'react-hooks/error-boundaries': 'off',
      'react-hooks/set-state-in-render': 'off',
      'react-hooks/unsupported-syntax': 'off',
      'react-hooks/config': 'off',
      'react-hooks/gating': 'off',
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/purity': 'off',
      'react-hooks/static-components': 'off',
      'react-hooks/immutability': 'off',
      'react-hooks/preserve-manual-memoization': 'off',
      'preserve-caught-error': 'off',
      'no-useless-assignment': 'off',
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/explicit-function-return-type": "off",
      "@typescript-eslint/explicit-module-boundary-types": "off",
      "no-console": "off",
      "prefer-const": "error",
      "no-var": "error",
      // One source for web and React Native (CLAUDE.md): only the platform
      // neutral @sudobility/ui, never a platform package or a DOM element.
      "no-restricted-imports": [
        "error",
        {
          paths: [
            "react-dom",
            "react-native",
            "@sudobility/components",
            "@sudobility/components-rn",
            "@sudobility/building_blocks",
            "@sudobility/building_blocks_rn",
            // Pulls the Firebase JS SDK into React Native bundles.
            "@sudobility/auth_lib/auth-js",
          ].map((name) => ({
            name,
            message: "Import from @sudobility/ui and its subpaths (one source for web and React Native).",
          })),
          patterns: [
            {
              group: [
                "@sudobility/components/*",
                "@sudobility/components-rn/*",
                "@sudobility/building_blocks/*",
                "@sudobility/building_blocks_rn/*",
                "@heroicons/*",
                "react-native-svg",
              ],
              message: "Web or React Native only: import from @sudobility/ui and its subpaths.",
            },
          ],
        },
      ],
      "no-restricted-syntax": [
        "error",
        {
          selector: "JSXOpeningElement > JSXIdentifier[name=/^[a-z]/]",
          message: "No DOM elements: use the components of @sudobility/ui/components.",
        },
      ],
      "no-restricted-globals": [
        "error",
        ...["window", "document", "navigator", "location", "localStorage"].map(
          (name) => ({
            name,
            message: "Browser only: use the platform services of @sudobility/ui/components.",
          })
        ),
      ],
    },
  },
];
