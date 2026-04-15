# Node.js Express API with Datadog on Azure App Service

A demo Express 5 REST API deployed to Azure App Service (Linux) with full Datadog APM tracing, structured JSON logging, and a Datadog Agent sidecar container -- all provisioned via Bicep.

## What's included

- **Express 5 API** with TypeScript -- order management CRUD endpoints
- **Datadog APM tracing** via `dd-trace` injected through `NODE_OPTIONS`
- **Structured JSON logging** via Winston with automatic trace ID correlation (`dd.trace_id`, `dd.span_id`)
- **Datadog Agent sidecar** running alongside the app on Azure App Service
- **Bicep infrastructure-as-code** with fully parameterized configuration

## API endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | Health check |
| GET | `/orders` | List all orders |
| GET | `/orders/:id` | Get order by ID |
| POST | `/orders` | Create order |
| PUT | `/orders/:id` | Update order |
| DELETE | `/orders/:id` | Delete order |

## Project structure

```
src/
  index.ts           # Server entry point
  app.ts             # Express app with request logging middleware
  logger.ts          # Winston logger (JSON format, DD trace injection)
  routes/orders.ts   # Order CRUD routes with operation logging
  models/order.ts    # Order types and in-memory storage
infra/
  main.bicep         # Azure infrastructure (App Service + Datadog sidecar)
  main.bicepparam    # Parameters (read from environment variables)
```

## Prerequisites

- [Node.js](https://nodejs.org/) 22+
- [Azure CLI](https://learn.microsoft.com/en-us/cli/azure/install-azure-cli)
- An Azure subscription with a resource group created
- A [Datadog](https://www.datadoghq.com/) account and API key

## Local development

```bash
npm install
npm run dev
```

The app starts at `http://localhost:3000`.

## Deploy to Azure

### 1. Set environment variables

```bash
export AZURE_LOCATION='eastus2'
export APP_SERVICE_PLAN_NAME='your-plan-name'
export WEB_APP_NAME='your-app-name'          # must be globally unique
export SKU_NAME='B2'
export SKU_TIER='Basic'
export DD_API_KEY='your-datadog-api-key'
export DD_SITE='datadoghq.com'               # or us3.datadoghq.com, datadoghq.eu, etc.
export DD_ENV='prod'
export DD_VERSION='1.0.0'
```

### 2. Provision infrastructure

```bash
az deployment group create \
  --resource-group <your-resource-group> \
  --template-file infra/main.bicep \
  --parameters infra/main.bicepparam
```

This creates:
- An App Service Plan (Linux)
- A Web App with Node.js 22 LTS and Datadog environment variables
- A Datadog Agent sidecar container listening on port 8126

### 3. Build and deploy code

```bash
npm run build

zip -r deploy.zip . -x '.git/*' 'node_modules/*' '.env' 'deploy.zip'

az webapp deploy \
  --resource-group <your-resource-group> \
  --name $WEB_APP_NAME \
  --src-path deploy.zip \
  --type zip
```

The deployment sends source code + pre-compiled `dist/` to Azure. Oryx runs `npm install` on the server to get Linux-native dependencies (required for `dd-trace` native modules).

### 4. Verify

```bash
curl https://$WEB_APP_NAME.azurewebsites.net/
curl https://$WEB_APP_NAME.azurewebsites.net/orders
```

## How Datadog integration works

### Tracing

`dd-trace` is loaded via the `NODE_OPTIONS=--require dd-trace/init` environment variable. This injects the tracer before any application code runs, automatically instrumenting Express routes and middleware.

### Logging

Winston outputs JSON logs to stdout. With `DD_LOGS_INJECTION=true`, dd-trace patches Winston to add `dd.trace_id` and `dd.span_id` to every log entry, enabling log-to-trace correlation in Datadog.

Example log output:
```json
{
  "dd": {
    "trace_id": "21199623e857fff53381aa8a66f13050",
    "span_id": "2595868417594543859",
    "env": "prod",
    "service": "my-azure-app-node-dd-test",
    "version": "1.0.0"
  },
  "level": "info",
  "message": "request completed",
  "method": "GET",
  "url": "/orders",
  "status": 200,
  "duration": 2
}
```

### Sidecar agent

The Datadog Agent runs as a sidecar container (`svlsddagent.azurecr.io/serverless-sidecar:latest`) sharing the network namespace with the app. dd-trace sends traces to `localhost:8126`, and the sidecar forwards them to Datadog's intake.

## Bicep parameters

All parameters are read from environment variables via `readEnvironmentVariable()` in `main.bicepparam`.

| Env variable | Bicep parameter | Description |
|---|---|---|
| `AZURE_LOCATION` | `location` | Azure region |
| `APP_SERVICE_PLAN_NAME` | `appServicePlanName` | App Service Plan name |
| `WEB_APP_NAME` | `webAppName` | Web App name (globally unique) |
| `SKU_NAME` | `skuName` | Plan SKU name (e.g. B2, S1, P1v3) |
| `SKU_TIER` | `skuTier` | Plan SKU tier (e.g. Basic, Standard, PremiumV3) |
| `DD_API_KEY` | `ddApiKey` | Datadog API key (stored as @secure param) |
| `DD_SITE` | `ddSite` | Datadog site (e.g. datadoghq.com) |
| `DD_ENV` | `ddEnv` | Datadog environment tag |
| `DD_VERSION` | `ddVersion` | Application version tag |
