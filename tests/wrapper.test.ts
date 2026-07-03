import { describe, expect, it } from "vitest";
import { UniRateAPIWrapper } from "../src/wrapper.js";
import { makeFetch } from "./mock-fetch.js";

const makeWrapper = (routes: Parameters<typeof makeFetch>[0]) => {
  const handle = makeFetch(routes);
  const wrapper = new UniRateAPIWrapper({ apiKey: "test-key", fetch: handle.fetch });
  return { wrapper, calls: handle.calls };
};

describe("UniRateAPIWrapper", () => {
  it("reads UNIRATE_API_KEY from env when apiKey omitted", () => {
    process.env["UNIRATE_API_KEY"] = "env-key";
    const { fetch } = makeFetch({ "/api/rates": { body: { rate: "1.0" } } });
    const w = new UniRateAPIWrapper({ fetch });
    process.env["UNIRATE_API_KEY"] = "";
    expect(w).toBeInstanceOf(UniRateAPIWrapper);
  });

  it("getRate returns a number for a pair", async () => {
    const { wrapper } = makeWrapper({ "/api/rates": { body: { rate: "0.85" } } });
    expect(await wrapper.getRate("USD", "EUR")).toBe(0.85);
  });

  it("getRate returns a map without target", async () => {
    const { wrapper } = makeWrapper({
      "/api/rates": { body: { rates: { EUR: 0.85, GBP: 0.75 } } },
    });
    const r = await wrapper.getRate("USD");
    expect(r).toEqual({ EUR: 0.85, GBP: 0.75 });
  });

  it("convert returns a number", async () => {
    const { wrapper } = makeWrapper({ "/api/convert": { body: { result: "85" } } });
    expect(await wrapper.convert("USD", "EUR", 100)).toBe(85);
  });

  it("convert defaults amount to 1", async () => {
    const { wrapper, calls } = makeWrapper({
      "/api/convert": { body: { result: "0.85" } },
    });
    await wrapper.convert("USD", "EUR");
    expect(calls[0]).toMatch(/amount=1/);
  });

  it("listCurrencies returns array", async () => {
    const { wrapper } = makeWrapper({
      "/api/currencies": { body: { currencies: ["USD", "EUR"] } },
    });
    expect(await wrapper.listCurrencies()).toEqual(["USD", "EUR"]);
  });

  it("run returns a human-readable sentence", async () => {
    const { wrapper } = makeWrapper({ "/api/convert": { body: { result: "92.5" } } });
    const result = await wrapper.run("USD", "EUR", 100);
    expect(result).toBe("100 USD = 92.5 EUR (UniRate latest rate)");
  });

  it("run uses amount=1 by default", async () => {
    const { wrapper, calls } = makeWrapper({ "/api/convert": { body: { result: "0.85" } } });
    const result = await wrapper.run("USD", "EUR");
    expect(result).toBe("1 USD = 0.85 EUR (UniRate latest rate)");
    expect(calls[0]).toMatch(/amount=1/);
  });

  it("run upcases currency codes in output", async () => {
    const { wrapper } = makeWrapper({ "/api/convert": { body: { result: "0.85" } } });
    const result = await wrapper.run("usd", "eur", 1);
    expect(result).toBe("1 USD = 0.85 EUR (UniRate latest rate)");
  });

  it("propagates errors from the client", async () => {
    const { wrapper } = makeWrapper({
      "/api/convert": { status: 401, body: { error: "unauthorized" } },
    });
    await expect(wrapper.convert("USD", "EUR", 100)).rejects.toThrow();
  });
});
