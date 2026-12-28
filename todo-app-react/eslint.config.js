import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

// no-unused-vars does not see identifiers that appear only in JSX.
const jsxUsesVars = {
  rules: {
    'jsx-uses-vars': {
      meta: { type: 'problem' },
      create(context) {
        const mark = (nameNode, refNode) => {
          if (!nameNode) return
          if (nameNode.type === 'JSXMemberExpression') {
            mark(nameNode.object, refNode)
            return
          }
          if (nameNode.type === 'JSXIdentifier') {
            context.sourceCode.markVariableAsUsed(nameNode.name, refNode)
          }
        }
        return {
          JSXOpeningElement(node) {
            mark(node.name, node)
          },
        }
      },
    },
  },
}

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{js,jsx}'],
    plugins: {
      'life-jsx': jsxUsesVars,
    },
    extends: [
      js.configs.recommended,
      reactHooks.configs['recommended-latest'],
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        ecmaVersion: 'latest',
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    rules: {
      'life-jsx/jsx-uses-vars': 'error',
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]', caughtErrorsIgnorePattern: '^_' }],
    },
  },
])
