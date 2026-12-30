import baseConfig, { angularConfig } from '../../eslint.config.mjs'

export default [
  ...baseConfig,
  ...angularConfig({
    directivePrefix: 'melDataplatform',
    componentPrefix: 'mel-datahub',
  }),
]
