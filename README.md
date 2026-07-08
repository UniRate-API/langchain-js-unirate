# @unirate/langchain-js

LangChain.js integration for the [UniRate](https://unirateapi.com) currency-exchange API.

Drop three structured tools into any LangChain.js agent to handle FX queries: exchange currency amounts, look up rates, and list supported currencies. Mirrors the Python [`langchain-unirate`](https://github.com/UniRate-API/langchain-unirate) package.

**[UniRate API](https://unirateapi.com) · 593+ fiat, crypto & commodity instruments · Free tier available**

## Installation

```bash
npm install @unirate/langchain-js @langchain/core zod
```

`@langchain/core` and `zod` are peer dependencies — install them alongside this package.

## Quick start

```typescript
import { createUniRateTools, UniRateAPIWrapper } from "@unirate/langchain-js";
import { ChatOpenAI } from "@langchain/openai";
import { AgentExecutor, createToolCallingAgent } from "langchain/agents";
import { ChatPromptTemplate } from "@langchain/core/prompts";

// Share one wrapper across all tools
const wrapper = new UniRateAPIWrapper({ apiKey: process.env.UNIRATE_API_KEY });
const tools = createUniRateTools(wrapper);

const llm = new ChatOpenAI({ model: "gpt-4o" });
const prompt = ChatPromptTemplate.fromMessages([
  ["system", "You are a helpful currency assistant."],
  ["human", "{input}"],
  ["placeholder", "{agent_scratchpad}"],
]);

const agent = createToolCallingAgent({ llm, tools, prompt });
const executor = new AgentExecutor({ agent, tools });

const result = await executor.invoke({ input: "Convert 250 USD to JPY" });
console.log(result.output);
```

## Tools

### `unirate_exchange` — `UniRateExchangeTool`

Convert an amount from one currency to another.

| Parameter | Type | Description |
|---|---|---|
| `from_currency` | `string` | ISO 4217 source code (e.g. `"USD"`, `"BTC"`) |
| `to_currency` | `string` | ISO 4217 target code |
| `amount` | `number` (optional) | Amount to convert, defaults to 1 |

```typescript
const tool = new UniRateExchangeTool({ apiKey: "..." });
await tool.invoke({ from_currency: "USD", to_currency: "EUR", amount: 100 });
// → "100 USD = 92.5 EUR (UniRate latest rate)"
```

### `unirate_rate` — `UniRateRateTool`

Look up the exchange rate between two currencies (or all rates from a base).

```typescript
const tool = new UniRateRateTool({ apiKey: "..." });
await tool.invoke({ from_currency: "USD", to_currency: "EUR" });
// → "1 USD = 0.925 EUR (UniRate latest rate)"
```

### `unirate_currencies` — `UniRateCurrenciesTool`

List all 593+ supported currency codes.

```typescript
const tool = new UniRateCurrenciesTool({ apiKey: "..." });
await tool.invoke({});
// → "UniRate supports 593 currencies: USD, EUR, GBP, ..."
```

## `UniRateAPIWrapper`

The wrapper class is available for use outside of an agent context:

```typescript
import { UniRateAPIWrapper } from "@unirate/langchain-js";

const wrapper = new UniRateAPIWrapper(); // reads UNIRATE_API_KEY from env
console.log(await wrapper.getRate("USD", "EUR")); // 0.925
console.log(await wrapper.convert("USD", "EUR", 100)); // 92.5
console.log(await wrapper.run("USD", "EUR", 100)); // "100 USD = 92.5 EUR (UniRate latest rate)"
```

## Factory convenience

```typescript
import { createUniRateTools } from "@unirate/langchain-js";

// Pass options directly — a shared wrapper is created internally
const [exchangeTool, rateTool, currenciesTool] = createUniRateTools({
  apiKey: process.env.UNIRATE_API_KEY,
});
```

## Errors

All errors extend `UniRateError`:

| HTTP | Class | Meaning |
|---|---|---|
| 400 | `InvalidRequestError` | Bad parameters |
| 401 | `AuthenticationError` | Missing/invalid API key |
| 403 | `ProRequiredError` | Historical endpoints (Pro plan) |
| 404 | `InvalidCurrencyError` | Unknown currency |
| 429 | `RateLimitError` | Rate limit exceeded |

## Security

- Zero runtime dependencies; `@langchain/core` and `zod` are peers provided by your app.
- Native `fetch` only — no transitive HTTP-client supply-chain surface.
- API key never leaves the server; tools are designed for server-side agent use.
- Published to npm with [provenance attestation](https://docs.npmjs.com/generating-provenance-statements).

## Part of the UniRate ecosystem

<!-- unirate-ecosystem-start -->
Official UniRate clients & framework integrations:
[Python](https://github.com/UniRate-API/unirate-api-python) ·
[Node](https://github.com/UniRate-API/unirate-api-nodejs) ·
[React](https://github.com/UniRate-API/react-unirate) ·
[Vue](https://github.com/UniRate-API/vue-unirate) ·
[Nuxt](https://github.com/UniRate-API/nuxt-unirate) ·
[Next.js](https://github.com/UniRate-API/next-unirate) ·
[SvelteKit](https://github.com/UniRate-API/sveltekit-unirate) ·
[NestJS](https://github.com/UniRate-API/nestjs-unirate) ·
[Remix](https://github.com/UniRate-API/remix-unirate) ·
[Angular](https://github.com/UniRate-API/angular-unirate) ·
[Astro](https://github.com/UniRate-API/astro-unirate) ·
[Eleventy](https://github.com/UniRate-API/eleventy-unirate) ·
[LangChain (Python)](https://github.com/UniRate-API/langchain-unirate) ·
[LangChain.js](https://github.com/UniRate-API/langchain-js-unirate) ·
[MCP server](https://github.com/UniRate-API/unirate-mcp)
<!-- unirate-ecosystem-end -->

<!-- unirate-ecosystem-footer:start -->
## UniRate ecosystem

UniRate ships official integrations for 40+ ecosystems, all maintained under the
[UniRate-API](https://github.com/UniRate-API) org.

**Core clients (9 languages)**
[Python](https://github.com/UniRate-API/unirate-api-python) ·
[Node.js / TypeScript](https://github.com/UniRate-API/unirate-api-nodejs) ·
[Go](https://github.com/UniRate-API/unirate-api-go) ·
[Rust](https://github.com/UniRate-API/unirate-api-rust) ·
[Java](https://github.com/UniRate-API/unirate-api-java) ·
[Ruby](https://github.com/UniRate-API/unirate-api-ruby) ·
[PHP](https://github.com/UniRate-API/unirate-api-php) ·
[.NET](https://github.com/UniRate-API/unirate-api-dotnet) ·
[Swift](https://github.com/UniRate-API/unirate-api-swift)

**JavaScript / TypeScript**
[React](https://github.com/UniRate-API/react-unirate) ·
[Next.js](https://github.com/UniRate-API/next-unirate) ·
[Remix](https://github.com/UniRate-API/remix-unirate) ·
[SvelteKit](https://github.com/UniRate-API/sveltekit-unirate) ·
[Vue](https://github.com/UniRate-API/vue-unirate) ·
[Angular](https://github.com/UniRate-API/angular-unirate) ·
[Nuxt](https://github.com/UniRate-API/nuxt-unirate) ·
[NestJS](https://github.com/UniRate-API/nestjs-unirate) ·
[tRPC](https://github.com/UniRate-API/trpc-unirate)

**Static-site generators**
[Astro](https://github.com/UniRate-API/astro-unirate) ·
[Eleventy](https://github.com/UniRate-API/eleventy-unirate) ·
[Hugo](https://github.com/UniRate-API/hugo-unirate) ·
[Jekyll](https://github.com/UniRate-API/jekyll-unirate)

**CMS & e-commerce**
[Wagtail](https://github.com/UniRate-API/wagtail-unirate) ·
[WordPress](https://github.com/UniRate-API/unirate-currency-converter) ·
[WooCommerce](https://github.com/UniRate-API/unirate-woocs) ·
[Drupal](https://github.com/UniRate-API/drupal-unirate) ·
[Strapi](https://github.com/UniRate-API/strapi-plugin-unirate) ·
[Medusa](https://github.com/UniRate-API/medusa-plugin-unirate) ·
[Symfony](https://github.com/UniRate-API/unirate-bundle) ·
[Laravel](https://github.com/UniRate-API/laravel-money-unirate) ·
[Directus](https://github.com/UniRate-API/directus-extension-unirate)

**Data, AI & backend**
[LangChain (Python)](https://github.com/UniRate-API/langchain-unirate) ·
[LangChain.js](https://github.com/UniRate-API/langchain-js-unirate) ·
[FastAPI](https://github.com/UniRate-API/fastapi-unirate) ·
[Flask](https://github.com/UniRate-API/flask-unirate) ·
[Django REST Framework](https://github.com/UniRate-API/djangorestframework-unirate) ·
[Apache Airflow](https://github.com/UniRate-API/airflow-provider-unirate) ·
[dbt](https://github.com/UniRate-API/dbt-unirate)

**Platform & tools**
[MCP server](https://github.com/UniRate-API/unirate-mcp) ·
[CLI](https://github.com/UniRate-API/unirate-cli) ·
[Cloudflare Workers](https://github.com/UniRate-API/cloudflare-workers-unirate) ·
[Home Assistant](https://github.com/UniRate-API/unirate-home-assistant) ·
[n8n](https://github.com/UniRate-API/n8n-nodes-unirate) ·
[Google Sheets](https://github.com/UniRate-API/unirate-sheets) ·
[VS Code](https://github.com/UniRate-API/vscode-unirate) ·
[Obsidian](https://github.com/UniRate-API/obsidian-currency)

**Money library bridges**
[money gem (Ruby)](https://github.com/UniRate-API/money-unirate-api) ·
[NodaMoney (.NET)](https://github.com/UniRate-API/UniRateApi.NodaMoney)

Get a free API key at [unirateapi.com](https://unirateapi.com).
<!-- unirate-ecosystem-footer:end -->

## License

MIT © [UniRate](https://unirateapi.com)