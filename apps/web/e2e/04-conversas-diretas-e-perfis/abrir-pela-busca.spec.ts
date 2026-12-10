// spec: e2e/plans/04-conversas-diretas-e-perfis.plan.md
// seed: e2e/seed.spec.ts
import {
  directComposerOf,
  directHistoryOf,
  expect,
  expectDirectConversation,
  newConversationDialog,
  openNewConversation,
  searchConversation,
  test,
} from "../fixtures";

test.describe("Abrir uma Conversa direta pela busca", () => {
  test("busca a Pessoa, abre a Conversa direta com o foco no campo e envia uma Mensagem", async ({
    loggedInPage: page,
    person,
    otherPerson,
  }) => {
    const dialog = await openNewConversation(page);
    await expect(dialog.getByText("Escolha alguém para conversar em particular.")).toBeVisible();
    await expect(dialog.getByText("Busque por nome ou @usuário", { exact: true })).toBeVisible();
    await expect(dialog.getByRole("listbox", { name: "Pessoas encontradas" })).toBeHidden();

    const self = await searchConversation(dialog, person);
    await expect(self).toContainText(`${person.name} (você)`);
    const option = await searchConversation(dialog, otherPerson);
    await expect(option).toContainText(otherPerson.name);
    await expect(option).not.toContainText("(você)");

    await option.click();

    await expectDirectConversation(page, otherPerson);
    await expect(newConversationDialog(page)).toBeHidden();
    const composer = directComposerOf(page, otherPerson);
    await expect(composer).toBeFocused();
    await expect(page.getByRole("region", { name: "Começo da conversa" }).getByRole("paragraph")).toHaveText(
      `Este é o começo da sua conversa direta com ${otherPerson.name} (@${otherPerson.username}). Escreva a primeira mensagem.`,
    );
    await composer.fill("Oi, tudo bem?");
    await composer.press("Enter");
    const item = directHistoryOf(page, otherPerson).getByRole("listitem").filter({ hasText: "Oi, tudo bem?" });
    await expect(item).toContainText(person.name);
    await expect(item).not.toHaveAttribute("aria-busy");
    await expect(item.getByText("Não foi possível enviar.")).toHaveCount(0);
    await page.reload();
    await expect(item).toBeVisible();
  });
});
