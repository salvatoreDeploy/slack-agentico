// spec: e2e/plans/04-conversas-diretas-e-perfis.plan.md
// seed: e2e/seed.spec.ts
import {
  expect,
  expectDirectConversation,
  openNewConversation,
  routeNewConversationActions,
  searchConversation,
  test,
} from "../fixtures";

test.describe("Abrir uma Conversa direta pela busca", () => {
  test("a falha ao abrir mantém o diálogo com o aviso, e a nova tentativa abre a Conversa", async ({
    loggedInPage: page,
    otherPerson,
  }) => {
    let isFailing = true;
    await routeNewConversationActions(page, {
      open: async (route) => (isFailing ? route.abort() : route.continue()),
    });
    const url = page.url();
    const dialog = await openNewConversation(page);
    const option = await searchConversation(dialog, otherPerson);

    await option.click();

    await expect(dialog.getByRole("alert")).toHaveText("Não foi possível abrir a conversa. Tente de novo.");
    await expect(dialog).toBeVisible();
    expect(page.url()).toBe(url);
    await dialog.getByRole("combobox", { name: "Buscar pessoas" }).fill("zzninguemzz");
    await expect(dialog.getByRole("alert")).toHaveCount(0);
    await searchConversation(dialog, otherPerson);
    isFailing = false;
    await option.click();
    await expectDirectConversation(page, otherPerson);
  });
});
