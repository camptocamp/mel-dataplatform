import nx from '@nx/eslint-plugin'
import angular from 'angular-eslint'

export default [
  {
    ignores: ['**/dist', '**/out-tsc'],
  },
  ...nx.configs['flat/base'],
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          enforceBuildableLibDependency: true,
          allow: [],
          depConstraints: [
            {
              sourceTag: '*',
              onlyDependOnLibsWithTags: ['*'],
            },
          ],
        },
      ],
    },
  },
  ...nx.configs['flat/typescript'],
  ...nx.configs['flat/javascript'],
]

// The former `plugin:@nx/angular-template` config did not include the
// template accessibility rules, which `flat/angular-template` now enables.
// They are kept off, to be enabled separately.
const templateAccessibilityOff = {
  files: ['**/*.html'],
  rules: Object.fromEntries(
    angular.configs.templateAccessibility.flatMap((config) =>
      Object.keys(config.rules ?? {}).map((rule) => [rule, 'off'])
    )
  ),
}

// Rules for the projects with Angular code, to add after the base config
export const angularConfig = ({ directivePrefix, componentPrefix }) => [
  ...nx.configs['flat/angular'],
  {
    files: ['**/*.ts'],
    rules: {
      '@angular-eslint/directive-selector': [
        'error',
        {
          type: 'attribute',
          prefix: directivePrefix,
          style: 'camelCase',
        },
      ],
      '@angular-eslint/component-selector': [
        'error',
        {
          type: 'element',
          prefix: componentPrefix,
          style: 'kebab-case',
        },
      ],
      '@angular-eslint/prefer-standalone': 'off',
      '@angular-eslint/prefer-on-push-component-change-detection': 'off',
    },
  },
  ...nx.configs['flat/angular-template'],
  templateAccessibilityOff,
]
