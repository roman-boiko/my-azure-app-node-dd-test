using './main.bicep'

param location = readEnvironmentVariable('AZURE_LOCATION')
param appServicePlanName = readEnvironmentVariable('APP_SERVICE_PLAN_NAME')
param webAppName = readEnvironmentVariable('WEB_APP_NAME')
param skuName = readEnvironmentVariable('SKU_NAME')
param skuTier = readEnvironmentVariable('SKU_TIER')
param ddApiKey = readEnvironmentVariable('DD_API_KEY')
param ddSite = readEnvironmentVariable('DD_SITE')
param ddEnv = readEnvironmentVariable('DD_ENV')
param ddVersion = readEnvironmentVariable('DD_VERSION')
