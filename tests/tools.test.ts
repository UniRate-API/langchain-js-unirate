import { describe, expect, it } from "vitest";
import {
  UniRateCurrenciesTool,
  UniRateExchangeTool,
  UniRateRateTool,
  createUniRateTools,
} from "../src/tools.js";
import { UniRateAPIWrapper } from "../src/wrapper.js";
import { makeFetch } from "./mock-fetch.js";

const makeWrapper = (routes: Parameters<typeof makeFetch>[0]) => {
  const { fetch } = makeFetch(routes);
  return new UniRateAPIWrapper({ apiKey: "test-key", fetch });
};

describe("UniRateExchangeTool", () => {
  it("has the correct name and description", () => {
    const t = new UniRateExchangeTool(makeWrapper({}));
    expect(t.name).toBe("unirate_exchange");
    expect(t.description).toContain("UniRate");
  });

  it("invoke converts currency and returns a sentence", async () => {
    const wrapper = makeWrapper({ "/api/convert": { body: { result: "92.5" } } });
    const t = new UniRateExchangeTool(wrapper);
    const result = await t.invoke({ from_currency: "USD", to_currency: "EUR", amount: 100 });
    expect(result).toBe("100 USD = 92.5 EUR (UniRate latest rate)");
  });

  it("invoke defaults amount to 1", async () => {
    const wrapper = makeWrapper({ "/api/convert": { body: { result: "0.85" } } });
    const t = new UniRateExchangeTool(wrapper);
    const result = await t.invoke({ from_currency: "USD", to_currency: "EUR" });
    expect(result).toBe("1 USD = 0.85 EUR (UniRate latest rate)");
  });

  it("accepts UniRateAPIWrapperOptions and builds a wrapper internally", () => {
    const t = new UniRateExchangeTool({ apiKey: "direct-key" });
    expect(t).toBeInstanceOf(UniRateExchangeTool);
  });

  it("propagates errors from the wrapper", async () => {
    const wrapper = makeWrapper({ "/api/convert": { status: 403, body: {} } });
    const t = new UniRateExchangeTool(wrapper);
    await expect(t.invoke({ from_currency: "USD", to_currency: "EUR" })).rejects.toThrow();
  });
});

describe("UniRateRateTool", () => {
  it("has the correct name", () => {
    expect(new UniRateRateTool(makeWrapper({})).name).toBe("unirate_rate");
  });

  it("invoke with to_currency returns a single-pair sentence", async () => {
    const wrapper = makeWrapper({ "/api/rates": { body: { rate: "0.85" } } });
    const t = new UniRateRateTool(wrapper);
    const result = await t.invoke({ from_currency: "USD", to_currency: "EUR" });
    expect(result).toContain("1 USD = 0.85 EUR");
  });

  it("invoke without to_currency returns a summary of rates", async () => {
    const wrapper = makeWrapper({
      "/api/rates": {
        body: { rates: { EUR: 0.85, GBP: 0.75, JPY: 150, CAD: 1.3 } },
      },
    });
    const t = new UniRateRateTool(wrapper);
    const result = await t.invoke({ from_currency: "USD" });
    expect(result).toContain("Rates from USD");
    expect(result).toContain("EUR");
  });

  it("accepts wrapper options directly", () => {
    expect(new UniRateRateTool({ apiKey: "k" })).toBeInstanceOf(UniRateRateTool);
  });

  it("propagates errors", async () => {
    const wrapper = makeWrapper({ "/api/rates": { status: 401, body: {} } });
    const t = new UniRateRateTool(wrapper);
    await expect(t.invoke({ from_currency: "USD" })).rejects.toThrow();
  });
});

describe("UniRateCurrenciesTool", () => {
  it("has the correct name", () => {
    expect(new UniRateCurrenciesTool(makeWrapper({})).name).toBe("unirate_currencies");
  });

  it("invoke returns a sentence listing all currencies", async () => {
    const wrapper = makeWrapper({
      "/api/currencies": { body: { currencies: ["USD", "EUR", "GBP", "JPY"] } },
    });
    const t = new UniRateCurrenciesTool(wrapper);
    const result = await t.invoke({});
    expect(result).toContain("4 currencies");
    expect(result).toContain("USD");
    expect(result).toContain("GBP");
  });

  it("accepts wrapper options directly", () => {
    expect(new UniRateCurrenciesTool({ apiKey: "k" })).toBeInstanceOf(UniRateCurrenciesTool);
  });

  it("propagates errors", async () => {
    const wrapper = makeWrapper({ "/api/currencies": { status: 429, body: {} } });
    const t = new UniRateCurrenciesTool(wrapper);
    await expect(t.invoke({})).rejects.toThrow();
  });
});

describe("createUniRateTools", () => {
  it("returns an array of three tools", () => {
    const { fetch } = makeFetch({});
    const tools = createUniRateTools({ apiKey: "k", fetch });
    expect(tools).toHaveLength(3);
    expect(tools[0]).toBeInstanceOf(UniRateExchangeTool);
    expect(tools[1]).toBeInstanceOf(UniRateRateTool);
    expect(tools[2]).toBeInstanceOf(UniRateCurrenciesTool);
  });

  it("accepts a pre-built wrapper and shares it across tools", () => {
    const { fetch } = makeFetch({});
    const wrapper = new UniRateAPIWrapper({ apiKey: "k", fetch });
    const tools = createUniRateTools(wrapper);
    expect(tools).toHaveLength(3);
  });

  it("tools returned have distinct names", () => {
    const { fetch } = makeFetch({});
    const tools = createUniRateTools({ apiKey: "k", fetch });
    const names = tools.map((t) => t.name);
    expect(new Set(names).size).toBe(3);
  });
});
