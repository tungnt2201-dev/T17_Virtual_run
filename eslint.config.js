import globals from 'globals';
export default [
  { files: ['src/**/*.js'], languageOptions: { globals: { ...globals.browser, APP: 'readonly' } }, rules: { 'no-undef': 'error', 'no-import-assign': 'error' } },
];
