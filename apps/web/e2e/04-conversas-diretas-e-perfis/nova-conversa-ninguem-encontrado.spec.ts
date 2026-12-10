// spec: e2e/plans/04-conversas-diretas-e-perfis.plan.md
// seed: e2e/seed.spec.ts
import { expect, openNewConversation, test } from "../fixtures";

test.describe("Abrir uma Conversa direta pela busca", () => {
  test("um termo que não casa com ninguém mostra Ninguém encontrado", async ({ loggedInPage: page }) => {
    const dialog = await openNewConversation(page);

    await dialog.getByRole("combobox", { name: "Buscar pessoas" }).fill("zzninguemzz");

    await expect(dialog.getByRole("status")).toHaveText("Ninguém encontrado com esse nome ou @usuário.");
    await expect(dialog.getByRole("listbox", { name: "Pessoas encontradas" })).toBeHidden();
  });
});
