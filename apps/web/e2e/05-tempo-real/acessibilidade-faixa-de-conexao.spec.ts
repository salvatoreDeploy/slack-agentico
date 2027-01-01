// spec: e2e/plans/05-tempo-real.plan.md
// seed: e2e/seed.spec.ts
import AxeBuilder from "@axe-core/playwright";
import { blockRealtime, connectionBannerOf, expect, openChannel, test } from "../fixtures";

test.describe("Acessibilidade", () => {
  test("a faixa de conexão não tem violações do axe-core", async ({ loggedInPage: page, testChannel: channel }) => {
    await blockRealtime(page);
    await openChannel(page, channel);
    await expect(connectionBannerOf(page)).toBeVisible();

    const results = await new AxeBuilder({ page }).analyze();

    expect(results.violations).toEqual([]);
  });
});
