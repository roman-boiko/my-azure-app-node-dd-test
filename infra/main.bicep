targetScope = 'resourceGroup'

@description('Azure region for all resources')
param location string

@description('Name of the App Service Plan')
param appServicePlanName string

@description('Name of the Web App (must be globally unique)')
param webAppName string

@description('Node.js runtime version')
param nodeVersion string = '22-lts'

@description('App Service Plan SKU name')
param skuName string = 'B2'

@description('App Service Plan SKU tier')
param skuTier string = 'Basic'

@secure()
@description('Datadog API key')
param ddApiKey string

@description('Datadog site')
param ddSite string = 'datadoghq.com'

@description('Datadog environment tag')
param ddEnv string = 'prod'

@description('Application version for Datadog')
param ddVersion string = '1.0.0'

resource appServicePlan 'Microsoft.Web/serverfarms@2024-04-01' = {
  name: appServicePlanName
  location: location
  kind: 'linux'
  sku: {
    name: skuName
    tier: skuTier
  }
  properties: {
    reserved: true
  }
}

resource webApp 'Microsoft.Web/sites@2024-04-01' = {
  name: webAppName
  location: location
  kind: 'app,linux'
  properties: {
    serverFarmId: appServicePlan.id
    siteConfig: {
      linuxFxVersion: 'NODE|${nodeVersion}'
      appCommandLine: 'node dist/index.js'
      appSettings: [
        { name: 'NODE_ENV', value: 'production' }
        { name: 'NODE_OPTIONS', value: '--require dd-trace/init' }
        { name: 'SCM_DO_BUILD_DURING_DEPLOYMENT', value: 'true' }
        { name: 'CUSTOM_BUILD_COMMAND', value: 'echo "Build skipped - dist pre-compiled"' }
        { name: 'DD_SERVICE', value: webAppName }
        { name: 'DD_ENV', value: ddEnv }
        { name: 'DD_VERSION', value: ddVersion }
        { name: 'DD_SITE', value: ddSite }
        { name: 'DD_API_KEY', value: ddApiKey }
        { name: 'DD_LOGS_INJECTION', value: 'true' }
        { name: 'DD_RUNTIME_METRICS_ENABLED', value: 'true' }
        { name: 'DD_TRACE_ENABLED', value: 'true' }
        { name: 'DD_APM_ENABLED', value: 'true' }
        { name: 'DD_LOGS_ENABLED', value: 'true' }
      ]
    }
    httpsOnly: true
  }
}

resource datadogSidecar 'Microsoft.Web/sites/sitecontainers@2024-04-01' = {
  parent: webApp
  name: 'datadog'
  properties: {
    image: 'svlsddagent.azurecr.io/serverless-sidecar:latest'
    isMain: false
    targetPort: '8126'
    authType: 'Anonymous'
    environmentVariables: [
      { name: 'DD_API_KEY', value: 'DD_API_KEY' }
      { name: 'DD_SITE', value: 'DD_SITE' }
      { name: 'DD_SERVICE', value: 'DD_SERVICE' }
      { name: 'DD_ENV', value: 'DD_ENV' }
      { name: 'DD_APM_ENABLED', value: 'DD_APM_ENABLED' }
      { name: 'DD_LOGS_ENABLED', value: 'DD_LOGS_ENABLED' }
    ]
  }
}

output appUrl string = 'https://${webApp.properties.defaultHostName}'
output appName string = webApp.name
