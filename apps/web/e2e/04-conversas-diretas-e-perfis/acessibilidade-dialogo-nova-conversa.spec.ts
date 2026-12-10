// spec: e2e/plans/04-conversas-diretas-e-perfis.plan.md
// seed: e2e/seed.spec.ts
import AxeBuilder from "@axe-core/playwright";
import { expect, openNewConversation, searchConversation, test } from "../fixtures";

test.describe("Abrir uma Conversa direta pela busca", () => {
  test("o diálogo com resultados não tem violações do axe-core", async ({ loggedInPage: page, person }) => {
    const dialog = await openNewConversation(page);
    await searchConversation(dialog, person);

    const results = await new AxeBuilder({ page }).analyze();

    expect(results.violations).toEqual([]);
  });
});
