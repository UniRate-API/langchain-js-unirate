import { describe, expect, it } from "vitest";
import {
  AuthenticationError,
  InvalidCurrencyError,
  InvalidRequestError,
  ProRequiredError,
  RateLimitError,
  UniRateClient,
  UniRateError,
} from "../src/client.js";
import { makeFetch } from "./mock-fetch.js";

describe("UniRateClient", () => {
  it("rejects construction without an api key", () => {
    expect(() => new UniRateClient({ apiKey: "" })).toThrow(UniRateError);
  });

  it("getRate(from, to) returns a single number", async () => {
    const { fetch, calls } = makeFetch({
      "/api/rates": { body: { rate: "0.925" } },
    });
    const c = new UniRateClient({ apiKey: "k", fetch });
    const r = await c.getRate("USD", "EUR");
    expect(r).toBe(0.925);
    expect(calls[0]).toMatch(/from=USD/);
    expect(calls[0]).toMatch(/to=EUR/);
    expect(calls[0]).toMatch(/api_key=k/);
  });

  it("getRate coerces numeric string to number", async () => {
    const { fetch } = makeFetch({ "/api/rates": { body: { rate: "1.23456" } } });
    const c = new UniRateClient({ apiKey: "k", fetch });
    expect(await c.getRate("GBP", "USD")).toBe(1.23456);
  });

  it("getRate(from) without to returns the full map", async () => {
    const { fetch } = makeFetch({
      "/api/rates": { body: { rates: { EUR: "0.92", GBP: "0.80" } } },
    });
    const c = new UniRateClient({ apiKey: "k", fetch });
    const r = await c.getRate("USD");
    expect(r).toEqual({ EUR: 0.92, GBP: 0.8 });
  });

  it("getRate upcases the currency codes", async () => {
    const { fetch, calls } = makeFetch({ "/api/rates": { body: { rate: "0.9" } } });
    const c = new UniRateClient({ apiKey: "k", fetch });
    await c.getRate("usd", "eur");
    expect(calls[0]).toMatch(/from=USD/);
    expect(calls[0]).toMatch(/to=EUR/);
  });

  it("convert returns a number", async () => {
    const { fetch } = makeFetch({ "/api/convert": { body: { result: "92.50" } } });
    const c = new UniRateClient({ apiKey: "k", fetch });
    expect(await c.convert("EUR", 100, "USD")).toBe(92.5);
  });

  it("convert passes amount and both codes", async () => {
    const { fetch, calls } = makeFetch({ "/api/convert": { body: { result: "50" } } });
    const c = new UniRateClient({ apiKey: "k", fetch });
    await c.convert("GBP", 50, "USD");
    expect(calls[0]).toMatch(/from=USD/);
    expect(calls[0]).toMatch(/to=GBP/);
    expect(calls[0]).toMatch(/amount=50/);
  });

  it("listCurrencies returns the array", async () => {
    const { fetch } = makeFetch({
      "/api/currencies": { body: { currencies: ["USD", "EUR", "GBP"] } },
    });
    const c = new UniRateClient({ apiKey: "k", fetch });
    expect(await c.listCurrencies()).toEqual(["USD", "EUR", "GBP"]);
  });

  it("throws AuthenticationError on 401", async () => {
    const { fetch } = makeFetch({
      "/api/rates": { status: 401, body: { error: "bad key" } },
    });
    const c = new UniRateClient({ apiKey: "k", fetch });
    await expect(c.getRate("USD", "EUR")).rejects.toBeInstanceOf(AuthenticationError);
  });

  it("throws ProRequiredError on 403", async () => {
    const { fetch } = makeFetch({
      "/api/rates": { status: 403, body: {} },
    });
    const c = new UniRateClient({ apiKey: "k", fetch });
    await expect(c.getRate("USD", "EUR")).rejects.toBeInstanceOf(ProRequiredError);
  });

  it("throws InvalidCurrencyError on 404", async () => {
    const { fetch } = makeFetch({
      "/api/rates": { status: 404, body: {} },
    });
    const c = new UniRateClient({ apiKey: "k", fetch });
    await expect(c.getRate("XYZ", "EUR")).rejects.toBeInstanceOf(InvalidCurrencyError);
  });

  it("throws RateLimitError on 429", async () => {
    const { fetch } = makeFetch({
      "/api/rates": { status: 429, body: {} },
    });
    const c = new UniRateClient({ apiKey: "k", fetch });
    await expect(c.getRate("USD", "EUR")).rejects.toBeInstanceOf(RateLimitError);
  });

  it("throws InvalidRequestError on 400", async () => {
    const { fetch } = makeFetch({
      "/api/convert": { status: 400, body: {} },
    });
    const c = new UniRateClient({ apiKey: "k", fetch });
    await expect(c.convert("EUR", 0, "USD")).rejects.toBeInstanceOf(InvalidRequestError);
  });

  it("throws UniRateError on generic 5xx", async () => {
    const { fetch } = makeFetch({
      "/api/rates": { status: 503, body: { error: "overloaded" } },
    });
    const c = new UniRateClient({ apiKey: "k", fetch });
    const err = await c.getRate("USD", "EUR").catch((e) => e);
    expect(err).toBeInstanceOf(UniRateError);
    expect((err as UniRateError).status).toBe(503);
  });

  it("throws UniRateError when fetch rejects", async () => {
    const { fetch } = makeFetch({
      "/api/rates": { error: new Error("network failure") },
    });
    const c = new UniRateClient({ apiKey: "k", fetch });
    await expect(c.getRate("USD", "EUR")).rejects.toBeInstanceOf(UniRateError);
  });

  it("throws UniRateError on malformed getRate with-to response", async () => {
    const { fetch } = makeFetch({ "/api/rates": { body: {} } });
    const c = new UniRateClient({ apiKey: "k", fetch });
    await expect(c.getRate("USD", "EUR")).rejects.toThrow("Malformed");
  });

  it("throws UniRateError on malformed getRate no-to response", async () => {
    const { fetch } = makeFetch({ "/api/rates": { body: {} } });
    const c = new UniRateClient({ apiKey: "k", fetch });
    await expect(c.getRate("USD")).rejects.toThrow("Malformed");
  });

  it("throws UniRateError on malformed convert response", async () => {
    const { fetch } = makeFetch({ "/api/convert": { body: {} } });
    const c = new UniRateClient({ apiKey: "k", fetch });
    await expect(c.convert("EUR", 100, "USD")).rejects.toThrow("Malformed");
  });

  it("throws UniRateError on malformed listCurrencies response", async () => {
    const { fetch } = makeFetch({ "/api/currencies": { body: {} } });
    const c = new UniRateClient({ apiKey: "k", fetch });
    await expect(c.listCurrencies()).rejects.toThrow("Malformed");
  });

  it("throws UniRateError on non-JSON error response", async () => {
    const { fetch } = makeFetch({
      "/api/rates": { status: 503, rawText: "Service Unavailable" },
    });
    const c = new UniRateClient({ apiKey: "k", fetch });
    await expect(c.getRate("USD", "EUR")).rejects.toBeInstanceOf(UniRateError);
  });

  it("includes status code on error", async () => {
    const { fetch } = makeFetch({ "/api/rates": { status: 401, body: {} } });
    const c = new UniRateClient({ apiKey: "k", fetch });
    const err = await c.getRate("USD", "EUR").catch((e) => e);
    expect((err as UniRateError).status).toBe(401);
  });
});
