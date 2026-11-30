import { describe, expect, it } from "vitest";
import products from "./data/products.json";
import { resolveMaxPriceInput } from "./priceInput.js";

describe("resolveMaxPriceInput", () => {
  it("accepts inclusive data-derived boundaries, clears to unrestricted, and retains the prior filter for invalid values", () => {
    expect(resolveMaxPriceInput("9", true, products, null)).toBe(9);
    expect(resolveMaxPriceInput("129.99", true, products, 34)).toBe(129.99);
    expect(resolveMaxPriceInput("", true, products, 24.99)).toBeNull();

    expect(resolveMaxPriceInput("8.99", false, products, 24.99)).toBe(24.99);
    expect(resolveMaxPriceInput("130", false, products, 24.99)).toBe(24.99);
    // Data bounds remain authoritative even if a caller reports native validity incorrectly.
    expect(resolveMaxPriceInput("8.99", true, products, 24.99)).toBe(24.99);
    expect(resolveMaxPriceInput("130", true, products, 24.99)).toBe(24.99);
  });

  it("accepts the inclusive $9 data minimum and rejects 8.99 with the real products", () => {
    const prices = products.map(({ price }) => price);
    expect(Math.min(...prices)).toBe(9);
    expect(Math.max(...prices)).toBe(129.99);
    expect(resolveMaxPriceInput("9", true, products, 24.99)).toBe(9);
    expect(resolveMaxPriceInput("8.99", false, products, 24.99)).toBe(24.99);
    expect(resolveMaxPriceInput("8.99", true, products, 24.99)).toBe(24.99);
  });
});
