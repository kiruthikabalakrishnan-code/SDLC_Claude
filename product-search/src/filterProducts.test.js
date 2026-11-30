import { describe, expect, it } from "vitest";
import products from "./data/products.json";
import { CATEGORIES, filterProducts, formatPrice, formatProductCount } from "./filterProducts.js";

const sample = [
  { id: "a", name: "Wireless Headphones", category: "Electronics", price: 129.99 },
  { id: "b", name: "Wireless Mouse", category: "Electronics", price: 24.99 },
  { id: "c", name: "Linen Shirt", category: "Clothing", price: 34 },
  { id: "d", name: "Ceramic Mug", category: "Home", price: 12.5 },
];

describe("filterProducts", () => {
  it("matches case-insensitive name substrings and leaves an empty query unrestricted", () => {
    expect(filterProducts(sample, { query: "wIrElEsS" }).map(({ id }) => id)).toEqual(["a", "b"]);
    expect(filterProducts(sample, { query: "not-in-catalog" })).toEqual([]);
    expect(filterProducts(sample, { query: "" })).toHaveLength(sample.length);
  });

  it("supports each approved category and unrestricted All categories", () => {
    expect(CATEGORIES).toEqual(["Electronics", "Clothing", "Home", "Beauty"]);
    for (const category of CATEGORIES) {
      expect(filterProducts(sample, { category }).every((item) => item.category === category)).toBe(true);
    }
    expect(filterProducts(sample, { category: "All categories" })).toHaveLength(sample.length);
  });

  it("includes the maximum-price boundary and excludes prices above it", () => {
    expect(filterProducts(sample, { maxPrice: 24.99 }).map(({ id }) => id)).toEqual(["b", "d"]);
  });

  it("keeps an absent maximum unrestricted, including products at the data maximum", () => {
    expect(filterProducts(sample, { maxPrice: null })).toHaveLength(sample.length);
    expect(filterProducts(sample, { maxPrice: undefined })).toHaveLength(sample.length);
    expect(filterProducts(sample, { maxPrice: 129.99 })).toHaveLength(sample.length);
  });

  it("combines active filters with AND and returns an empty result when no item satisfies all", () => {
    expect(filterProducts(sample, { query: "WIRELESS", category: "Electronics", maxPrice: 25 }).map(({ id }) => id))
      .toEqual(["b"]);
    expect(filterProducts(sample, { query: "wireless", category: "Clothing", maxPrice: 25 })).toEqual([]);
  });
});

describe("Beauty category with the real product data", () => {
  const ids = (items) => items.map(({ id }) => id);

  it("Beauty products (real data) lists Moisturizer, Sunscreen and Lip tint in order with prices and placeholder image", () => {
    const beauty = filterProducts(products, { category: "Beauty" });
    expect(ids(beauty)).toEqual(["moisturizer", "sunscreen", "lip-tint"]);
    expect(beauty.map(({ name }) => name)).toEqual(["Moisturizer", "Sunscreen", "Lip tint"]);
    expect(beauty.map(({ price }) => price)).toEqual([12, 20, 9]);
    expect(beauty.every(({ image }) => image === "/placeholder.svg")).toBe(true);
  });

  it("Beauty products (real data) match name search case-insensitively (sun, LIP) and AND with category", () => {
    expect(ids(filterProducts(products, { category: "Beauty", query: "sun" }))).toEqual(["sunscreen"]);
    expect(ids(filterProducts(products, { category: "Beauty", query: "SUN" }))).toEqual(["sunscreen"]);
    expect(ids(filterProducts(products, { category: "Beauty", query: "LIP" }))).toEqual(["lip-tint"]);
    expect(ids(filterProducts(products, { category: "Beauty", query: "lip" }))).toEqual(["lip-tint"]);
    expect(ids(filterProducts(products, { query: "sun" }))).toEqual(["sunscreen"]);
  });

  it("Beauty products (real data) apply max price inclusively at 9, 12 and 20", () => {
    expect(ids(filterProducts(products, { category: "Beauty", maxPrice: 9 }))).toEqual(["lip-tint"]);
    expect(ids(filterProducts(products, { category: "Beauty", maxPrice: 12 }))).toEqual(["moisturizer", "lip-tint"]);
    expect(ids(filterProducts(products, { category: "Beauty", maxPrice: 20 }))).toEqual([
      "moisturizer", "sunscreen", "lip-tint",
    ]);
  });

  it("Electronics with 'sun' returns no products (real data)", () => {
    expect(filterProducts(products, { category: "Electronics", query: "sun" })).toEqual([]);
  });

  it("category counts are Electronics 5, Clothing 3, Home 4, Beauty 3 and total 15 (real data)", () => {
    const counts = Object.fromEntries(
      CATEGORIES.map((category) => [category, filterProducts(products, { category }).length]),
    );
    expect(counts).toEqual({ Electronics: 5, Clothing: 3, Home: 4, Beauty: 3 });
    expect(filterProducts(products, { category: "All categories" })).toHaveLength(15);
    expect(products).toHaveLength(15);
  });
});

describe("local product fixture and formatting", () => {
  it("contains at least ten products with valid fields, categories, and local images", () => {
    expect(products.length).toBeGreaterThanOrEqual(10);
    for (const product of products) {
      expect(product.id).toBeTruthy();
      expect(product.name).toBeTruthy();
      expect(CATEGORIES).toContain(product.category);
      expect(Number.isFinite(product.price)).toBe(true);
      expect(product.image).toMatch(/^\/[a-z0-9-]+\.svg$/i);
    }
  });

  it("formats USD values with exactly two fraction digits", () => {
    expect(formatPrice(12.5)).toBe("$12.50");
    expect(formatPrice(0)).toBe("$0.00");
  });

  it("formats zero, singular, and plural product counts", () => {
    expect(formatProductCount(0)).toBe("0 products found");
    expect(formatProductCount(1)).toBe("1 product found");
    expect(formatProductCount(2)).toBe("2 products found");
  });
});
