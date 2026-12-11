// spec: e2e/plans/04-conversas-diretas-e-perfis.plan.md
// seed: e2e/seed.spec.ts
import {
  channelsSection,
  directComposerOf,
  directConversationLink,
  directHistoryOf,
  expect,
  expectDirectConversation,
  expectGeral,
  openNewConversation,
  searchConversation,
  signIn,
  test,
} from "../fixtures";

test.describe("Conversas diretas na barra lateral", () => {
  test("depois da primeira Mensagem, a linha fica, e a outra Pessoa vê a Conversa direta ao entrar", async ({
    loggedInPage: page,
    browser,
    person,
    otherPerson,
  }) => {
    const dialog = await openNewConversation(page);
    await (await searchConversation(dialog, otherPerson)).click();
    await expectDirectConversation(page, otherPerson);
    const composer = directComposerOf(page, otherPerson);
    await composer.fill("Primeira mensagem");
    await composer.press("Enter");
    const sent = directHistoryOf(page, otherPerson).getByRole("listitem").filter({ hasText: "Primeira mensagem" });
    await expect(sent).not.toHaveAttribute("aria-busy");
    await channelsSection(page).getByRole("link", { name: "geral", exact: true }).click();
    await expectGeral(page);
    await expect(directConversationLink(page, otherPerson)).toBeVisible();
    const context = await browser.newContext();
    const otherPage = await context.newPage();

    await signIn(otherPage, otherPerson);

    await expectGeral(otherPage);
    await directConversationLink(otherPage, person).click();
    await expectDirectConversation(otherPage, person);
    await expect(directHistoryOf(otherPage, person)).toContainText("Primeira mensagem");
    await context.close();
  });
});
