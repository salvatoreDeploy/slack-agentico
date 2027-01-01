// spec: e2e/plans/05-tempo-real.plan.md
// seed: e2e/seed.spec.ts
import AxeBuilder from "@axe-core/playwright";
import { blockRealtime, expect, openChannel, test } from "../fixtures";

test.describe("Acessibilidade", () => {
  test("a faixa de conexão não tem violações do axe-core", async ({ loggedInPage: page, testChannel: channel }) => {
    await blockRealtime(page);
    await openChannel(page, channel);
    await expect(page.getByRole("status").filter({ hasText: "Sem conexão. Tentando reconectar…" })).toBeVisible();

    const results = await new AxeBuilder({ page }).analyze();

    expect(results.violations).toEqual([]);
  });
});
