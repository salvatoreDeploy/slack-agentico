// spec: e2e/plans/04-conversas-diretas-e-perfis.plan.md
// seed: e2e/seed.spec.ts
import {
  directComposerOf,
  expect,
  expectDirectConversation,
  openNewConversation,
  searchConversation,
  test,
} from "../fixtures";

test.describe("Abrir uma Conversa direta pela busca", () => {
  test("abre a Conversa consigo mesma, com (você) no cabeçalho e o texto do espaço próprio", async ({
    loggedInPage: page,
    person,
  }) => {
    const dialog = await openNewConversation(page);
    const option = await searchConversation(dialog, person);
    await expect(option).toContainText(`${person.name} (você)`);

    await option.click();

    await expectDirectConversation(page, person, { isSelf: true });
    await expect(page.getByRole("region", { name: "Começo da conversa" }).getByRole("paragraph")).toHaveText(
      "Este é o seu espaço. Escreva notas e rascunhos que só você vê.",
    );
    await expect(directComposerOf(page, person, { isSelf: true })).toBeFocused();
  });
});
