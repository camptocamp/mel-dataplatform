import pluginCypress from 'eslint-plugin-cypress'
import baseConfig from '../../eslint.config.mjs'

export default [...baseConfig, pluginCypress.configs.recommended]
