import { UniRateClient, type UniRateClientOptions } from "./client.js";

export interface UniRateAPIWrapperOptions {
  apiKey?: string;
  baseUrl?: string;
  fetch?: typeof fetch;
  timeoutMs?: number;
}

export class UniRateAPIWrapper {
  readonly #client: UniRateClient;

  constructor(opts: UniRateAPIWrapperOptions = {}) {
    const apiKey = opts.apiKey ?? process.env["UNIRATE_API_KEY"] ?? "";
    this.#client = new UniRateClient({
      apiKey,
      baseUrl: opts.baseUrl,
      fetch: opts.fetch,
      timeoutMs: opts.timeoutMs,
    } satisfies UniRateClientOptions);
  }

  async getRate(from: string, to?: string): Promise<number | Record<string, number>> {
    return this.#client.getRate(from, to);
  }

  async convert(from: string, to: string, amount = 1): Promise<number> {
    return this.#client.convert(to, amount, from);
  }

  async listCurrencies(): Promise<string[]> {
    return this.#client.listCurrencies();
  }

  async run(from: string, to: string, amount = 1): Promise<string> {
    const result = await this.convert(from, to, amount);
    return `${amount} ${from.toUpperCase()} = ${result} ${to.toUpperCase()} (UniRate latest rate)`;
  }
}
