// spec: e2e/plans/04-conversas-diretas-e-perfis.plan.md
// seed: e2e/seed.spec.ts
import {
  composerOf,
  expect,
  expectProfile,
  historyOf,
  insertMessage,
  messageAuthor,
  openChannel,
  profilePanel,
  tabUntilFocused,
  test,
} from "../fixtures";

test.describe("Perfil pelo autor da Mensagem", () => {
  test("abre e fecha o painel só pelo teclado, com o foco voltando ao autor", async ({
    loggedInPage: page,
    otherPerson,
    testChannel,
    database,
  }) => {
    await insertMessage(database, { channelId: testChannel.id, authorId: otherPerson.id, body: "Oi" });
    await openChannel(page, testChannel);
    const author = messageAuthor(historyOf(page, testChannel), otherPerson);
    const panel = profilePanel(page);
    await composerOf(page, testChannel).focus();
    await tabUntilFocused(page, author, { key: "Shift+Tab", max: 30 });

    await page.keyboard.press("Enter");

    await expect(panel.getByRole("heading", { name: "Perfil" })).toBeFocused();
    await expectProfile(panel, otherPerson);
    await page.keyboard.press("Tab");
    await expect(panel.getByRole("button", { name: "Fechar perfil" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(panel.getByRole("button", { name: "Enviar mensagem" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await expect(author).toBeFocused();

    await page.keyboard.press("Enter");
    await expect(panel.getByRole("heading", { name: "Perfil" })).toBeFocused();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expect(panel).toBeHidden();
    await expect(author).toBeFocused();
  });
});
