import { expect, test } from "@playwright/test";

test("renders local products with required details and USD prices", async ({ page }) => {
  await page.goto("/");
  const cards = page.getByRole("article");
  await expect(cards).toHaveCount(15);
  await expect(page.locator(".results-heading span")).toHaveText("15 products found");
  await expect(cards.first().getByRole("heading", { name: "Wireless Headphones" })).toBeVisible();
  await expect(cards.first().getByRole("img", { name: "Wireless Headphones" })).toHaveAttribute("src", "/placeholder.svg");
  await expect(cards.first()).toContainText("Electronics");
  await expect(cards.first()).toContainText("$129.99");
  await expect(page.getByRole("spinbutton", { name: "Maximum price (USD)" })).toHaveAttribute("min", "9");
  await expect(page.getByRole("spinbutton", { name: "Maximum price (USD)" })).toHaveAttribute("max", "129.99");
  await expect(page.getByRole("combobox", { name: "Category" }).locator("option")).toHaveText([
    "All categories", "Electronics", "Clothing", "Home", "Beauty",
  ]);
});

test("updates on filter changes using AND semantics and clears to unrestricted defaults", async ({ page }) => {
  await page.goto("/");
  const search = page.getByRole("searchbox", { name: "Search by name" });
  const category = page.getByRole("combobox", { name: "Category" });
  const maximum = page.getByRole("spinbutton", { name: "Maximum price (USD)" });
  const resultCount = page.locator(".results-heading span");

  await search.fill("WIRELESS");
  await expect(page.getByRole("article")).toHaveCount(2);
  await expect(resultCount).toHaveText("2 products found");
  await category.selectOption("Electronics");
  await expect(resultCount).toHaveText("2 products found");
  await maximum.fill("24.99");
  await expect(page.getByRole("article")).toHaveCount(1);
  await expect(page.getByRole("article").filter({ hasText: "Wireless Mouse" })).toHaveCount(1);
  await expect(page.getByRole("article").filter({ hasText: "Wireless Headphones" })).toHaveCount(0);
  await expect(resultCount).toHaveText("1 product found");

  await page.getByRole("button", { name: "Clear Filters" }).click();
  await expect(search).toHaveValue("");
  await expect(category).toHaveValue("All categories");
  await expect(maximum).toHaveValue("");
  await expect(page.getByRole("article")).toHaveCount(15);
  await expect(resultCount).toHaveText("15 products found");
});

test("keeps the previous valid price filter when below-minimum or above-maximum values are entered", async ({ page }) => {
  await page.goto("/");
  const maximum = page.getByRole("spinbutton", { name: "Maximum price (USD)" });
  const cards = page.getByRole("article");
  const resultCount = page.locator(".results-heading span");

  await maximum.fill("9");
  expect(await maximum.evaluate((element) => element.validity.valid)).toBe(true);
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText("Lip tint");

  await maximum.fill("12.50");
  expect(await maximum.evaluate((element) => element.validity.valid)).toBe(true);
  await expect(cards).toHaveCount(3);
  await expect(cards.first()).toContainText("Ceramic Mug");
  await expect(cards.filter({ hasText: "Moisturizer" })).toHaveCount(1);
  await expect(cards.filter({ hasText: "Lip tint" })).toHaveCount(1);

  await maximum.fill("129.99");
  expect(await maximum.evaluate((element) => element.validity.valid)).toBe(true);
  await expect(cards).toHaveCount(15);

  await maximum.fill("24.99");
  expect(await maximum.evaluate((element) => element.validity.valid)).toBe(true);
  await expect(cards).toHaveCount(9);
  await expect(resultCount).toHaveText("9 products found");

  await maximum.fill("8.99");
  expect(await maximum.evaluate((element) => element.validity.valid)).toBe(false);
  await expect(cards).toHaveCount(9);
  await expect(resultCount).toHaveText("9 products found");
  await expect(cards.filter({ hasText: "Wireless Mouse" })).toHaveCount(1);

  await maximum.fill("130");
  expect(await maximum.evaluate((element) => element.validity.valid)).toBe(false);
  await expect(cards).toHaveCount(9);
  await expect(resultCount).toHaveText("9 products found");
  await expect(cards.filter({ hasText: "Wireless Mouse" })).toHaveCount(1);
  await expect(page.getByRole("status")).toHaveCount(0);

  await page.getByRole("button", { name: "Clear Filters" }).click();
  await expect(maximum).toHaveValue("");
  expect(await maximum.evaluate((element) => element.validity.valid)).toBe(true);
  await expect(cards).toHaveCount(15);
});

test("shows the exact empty-state text for a nonmatching search", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("searchbox", { name: "Search by name" }).fill("no matching item");
  await expect(page.locator(".results-heading span")).toHaveText("0 products found");
  await expect(page.getByRole("status")).toHaveText("No products found");
  await expect(page.getByRole("article")).toHaveCount(0);
});

test("uses the same local placeholder when a product image fails", async ({ page }) => {
  await page.goto("/");
  const image = page.getByRole("img", { name: "Wireless Headphones" });
  await image.evaluate((element) => {
    element.src = "/missing-image.svg";
  });
  await expect(image).toHaveAttribute("src", "/placeholder.svg");
});

for (const viewport of [{ width: 375, height: 667 }, { width: 1366, height: 768 }]) {
  test(`reflows without horizontal overflow and keeps controls usable at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/");

    const controls = [
      page.getByRole("searchbox", { name: "Search by name" }),
      page.getByRole("combobox", { name: "Category" }),
      page.getByRole("spinbutton", { name: "Maximum price (USD)" }),
      page.getByRole("button", { name: "Clear Filters" }),
    ];
    const hasOverflow = () => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    const expectControlsUsable = async () => {
      for (const control of controls) {
        await expect(control).toBeVisible();
        await expect(control).toBeEnabled();
        const bounds = await control.boundingBox();
        expect(bounds).not.toBeNull();
        expect(bounds.x).toBeGreaterThanOrEqual(0);
        expect(bounds.x + bounds.width).toBeLessThanOrEqual(viewport.width);
        expect(bounds.height).toBeGreaterThanOrEqual(40);
      }
    };

    expect(await hasOverflow()).toBe(false);
    await expectControlsUsable();

    await page.getByRole("combobox", { name: "Category" }).selectOption("Beauty");
    await expect(page.getByRole("article")).toHaveCount(3);
    expect(await hasOverflow()).toBe(false);
    await expectControlsUsable();

    await page.getByRole("searchbox", { name: "Search by name" }).fill("water");
    await page.getByRole("combobox", { name: "Category" }).selectOption("Home");
    await page.getByRole("spinbutton", { name: "Maximum price (USD)" }).fill("16.25");
    await expect(page.getByRole("article")).toHaveCount(1);
    await page.getByRole("button", { name: "Clear Filters" }).click();
    await expect(page.getByRole("article")).toHaveCount(15);
  });
}

test("All categories shows the three Beauty products with prices and placeholder image", async ({ page }) => {
  await page.goto("/");
  const cards = page.getByRole("article");
  await expect(cards).toHaveCount(15);
  await expect(page.locator(".results-heading span")).toHaveText("15 products found");
  for (const [name, price] of [["Moisturizer", "$12.00"], ["Sunscreen", "$20.00"], ["Lip tint", "$9.00"]]) {
    const card = cards.filter({ has: page.getByRole("heading", { name }) });
    await expect(card).toHaveCount(1);
    await expect(card).toContainText("Beauty");
    await expect(card).toContainText(price);
    await expect(card.getByRole("img", { name })).toHaveAttribute("src", "/placeholder.svg");
  }
});

test("selecting Beauty shows exactly the three Beauty products", async ({ page }) => {
  await page.goto("/");
  const cards = page.getByRole("article");
  await page.getByRole("combobox", { name: "Category" }).selectOption("Beauty");
  await expect(cards).toHaveCount(3);
  await expect(page.locator(".results-heading span")).toHaveText("3 products found");
  await expect(cards.nth(0)).toContainText("Moisturizer");
  await expect(cards.nth(0)).toContainText("$12.00");
  await expect(cards.nth(1)).toContainText("Sunscreen");
  await expect(cards.nth(1)).toContainText("$20.00");
  await expect(cards.nth(2)).toContainText("Lip tint");
  await expect(cards.nth(2)).toContainText("$9.00");
});

test("Beauty combined with name search is case-insensitive", async ({ page }) => {
  await page.goto("/");
  const cards = page.getByRole("article");
  const search = page.getByRole("searchbox", { name: "Search by name" });
  await page.getByRole("combobox", { name: "Category" }).selectOption("Beauty");

  await search.fill("sun");
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText("Sunscreen");
  await expect(page.locator(".results-heading span")).toHaveText("1 product found");

  await search.fill("LIP");
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText("Lip tint");
  await expect(page.locator(".results-heading span")).toHaveText("1 product found");
});

test("Beauty combined with maximum price is inclusive at 9, 12 and 20", async ({ page }) => {
  await page.goto("/");
  const cards = page.getByRole("article");
  const maximum = page.getByRole("spinbutton", { name: "Maximum price (USD)" });
  await page.getByRole("combobox", { name: "Category" }).selectOption("Beauty");

  await maximum.fill("9");
  expect(await maximum.evaluate((element) => element.validity.valid)).toBe(true);
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText("Lip tint");

  await maximum.fill("12");
  expect(await maximum.evaluate((element) => element.validity.valid)).toBe(true);
  await expect(cards).toHaveCount(2);
  await expect(cards.filter({ hasText: "Lip tint" })).toHaveCount(1);
  await expect(cards.filter({ hasText: "Moisturizer" })).toHaveCount(1);

  await maximum.fill("20");
  expect(await maximum.evaluate((element) => element.validity.valid)).toBe(true);
  await expect(cards).toHaveCount(3);

  await maximum.fill("8.99");
  expect(await maximum.evaluate((element) => element.validity.valid)).toBe(false);
  await expect(cards).toHaveCount(3);
  await expect(page.locator(".results-heading span")).toHaveText("3 products found");
});

test("Electronics with 'sun' shows the exact empty state", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("combobox", { name: "Category" }).selectOption("Electronics");
  await page.getByRole("searchbox", { name: "Search by name" }).fill("sun");
  await expect(page.getByRole("article")).toHaveCount(0);
  await expect(page.locator(".results-heading span")).toHaveText("0 products found");
  await expect(page.getByRole("status")).toHaveText("No products found");
});

test("Electronics, Clothing and Home keep their counts and exclude Beauty", async ({ page }) => {
  await page.goto("/");
  const category = page.getByRole("combobox", { name: "Category" });
  const cards = page.getByRole("article");
  for (const [name, count] of [["Electronics", 5], ["Clothing", 3], ["Home", 4]]) {
    await category.selectOption(name);
    await expect(cards).toHaveCount(count);
    await expect(page.locator(".results-heading span")).toHaveText(`${count} products found`);
    await expect(cards.filter({ hasText: "Beauty" })).toHaveCount(0);
  }
});

test("Clear Filters from active Beauty filters restores defaults", async ({ page }) => {
  await page.goto("/");
  const search = page.getByRole("searchbox", { name: "Search by name" });
  const category = page.getByRole("combobox", { name: "Category" });
  const maximum = page.getByRole("spinbutton", { name: "Maximum price (USD)" });

  await category.selectOption("Beauty");
  await search.fill("sun");
  await maximum.fill("20");
  await expect(page.getByRole("article")).toHaveCount(1);

  await page.getByRole("button", { name: "Clear Filters" }).click();
  await expect(search).toHaveValue("");
  await expect(category).toHaveValue("All categories");
  await expect(maximum).toHaveValue("");
  await expect(page.getByRole("article")).toHaveCount(15);
  await expect(page.locator(".results-heading span")).toHaveText("15 products found");
});
