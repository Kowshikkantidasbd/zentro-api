import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'frontend/**/*', 'Backend/**/*']
  },
  firebaseRulesPlugin.configs['flat/recommended']
];
