import { StructuredTool } from "@langchain/core/tools";
import { z } from "zod";
import { UniRateAPIWrapper, type UniRateAPIWrapperOptions } from "./wrapper.js";

const exchangeSchema = z.object({
  from_currency: z.string().describe(
    "ISO 4217 source currency code (e.g. 'USD', 'EUR'). Crypto and commodity tickers also supported (e.g. 'BTC', 'XAU').",
  ),
  to_currency: z.string().describe("ISO 4217 target currency code to convert into."),
  amount: z.number().optional().describe("Amount of the source currency to convert. Defaults to 1."),
});

const rateSchema = z.object({
  from_currency: z.string().describe("ISO 4217 base currency code."),
  to_currency: z.string().optional().describe(
    "ISO 4217 target currency code. Omit to get all rates from the base currency.",
  ),
});

const currenciesSchema = z.object({});

export class UniRateExchangeTool extends StructuredTool<typeof exchangeSchema> {
  name = "unirate_exchange";
  description =
    "Convert an amount from one currency to another at the current market rate using the UniRate API. " +
    "Supports 593+ fiat currencies, crypto, and commodities. " +
    "Input: source currency code, target currency code, and optional amount (defaults to 1).";
  schema = exchangeSchema;

  #wrapper: UniRateAPIWrapper;

  constructor(wrapperOrOpts?: UniRateAPIWrapper | UniRateAPIWrapperOptions) {
    super();
    this.#wrapper =
      wrapperOrOpts instanceof UniRateAPIWrapper
        ? wrapperOrOpts
        : new UniRateAPIWrapper(wrapperOrOpts);
  }

  protected async _call({
    from_currency,
    to_currency,
    amount = 1,
  }: z.infer<typeof exchangeSchema>): Promise<string> {
    return this.#wrapper.run(from_currency, to_currency, amount);
  }
}

export class UniRateRateTool extends StructuredTool<typeof rateSchema> {
  name = "unirate_rate";
  description =
    "Look up the current exchange rate between two currencies using the UniRate API. " +
    "When a target currency is provided, returns a single rate. " +
    "When omitted, returns all rates from the base currency.";
  schema = rateSchema;

  #wrapper: UniRateAPIWrapper;

  constructor(wrapperOrOpts?: UniRateAPIWrapper | UniRateAPIWrapperOptions) {
    super();
    this.#wrapper =
      wrapperOrOpts instanceof UniRateAPIWrapper
        ? wrapperOrOpts
        : new UniRateAPIWrapper(wrapperOrOpts);
  }

  protected async _call({
    from_currency,
    to_currency,
  }: z.infer<typeof rateSchema>): Promise<string> {
    const result = await this.#wrapper.getRate(from_currency, to_currency);
    if (typeof result === "number") {
      return `1 ${from_currency.toUpperCase()} = ${result} ${to_currency!.toUpperCase()} (UniRate latest rate)`;
    }
    const pairs = Object.entries(result as Record<string, number>)
      .slice(0, 10)
      .map(([code, rate]) => `${code}: ${rate}`)
      .join(", ");
    return `Rates from ${from_currency.toUpperCase()} (first 10): ${pairs}`;
  }
}

export class UniRateCurrenciesTool extends StructuredTool<typeof currenciesSchema> {
  name = "unirate_currencies";
  description =
    "List all currency codes supported by the UniRate API (593+ fiat, crypto, and commodity instruments).";
  schema = currenciesSchema;

  #wrapper: UniRateAPIWrapper;

  constructor(wrapperOrOpts?: UniRateAPIWrapper | UniRateAPIWrapperOptions) {
    super();
    this.#wrapper =
      wrapperOrOpts instanceof UniRateAPIWrapper
        ? wrapperOrOpts
        : new UniRateAPIWrapper(wrapperOrOpts);
  }

  protected async _call(_: z.infer<typeof currenciesSchema>): Promise<string> {
    const currencies = await this.#wrapper.listCurrencies();
    return `UniRate supports ${currencies.length} currencies: ${currencies.join(", ")}`;
  }
}

export function createUniRateTools(
  wrapperOrOpts?: UniRateAPIWrapper | UniRateAPIWrapperOptions,
): [UniRateExchangeTool, UniRateRateTool, UniRateCurrenciesTool] {
  const wrapper =
    wrapperOrOpts instanceof UniRateAPIWrapper
      ? wrapperOrOpts
      : new UniRateAPIWrapper(wrapperOrOpts);
  return [
    new UniRateExchangeTool(wrapper),
    new UniRateRateTool(wrapper),
    new UniRateCurrenciesTool(wrapper),
  ];
}
