import tseslint from "typescript-eslint";
export default [
  ...tseslint.configs.recommended,
  { ignores: [".next/**", "node_modules/**", "next-env.d.ts"] },
  { rules: { "no-empty": ["error", { allowEmptyCatch: true }] } },
];
