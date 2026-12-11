// spec: e2e/plans/04-conversas-diretas-e-perfis.plan.md
// seed: e2e/seed.spec.ts
import {
  expect,
  expectGeral,
  expectProfile,
  historyOf,
  insertMessage,
  messageAuthor,
  messageAuthorAvatar,
  openChannel,
  profilePanel,
  test,
} from "../fixtures";

test.describe("Perfil pelo autor da Mensagem", () => {
  test("o nome e o avatar do autor abrem e trocam o perfil, e a troca de endereço fecha o painel", async ({
    loggedInPage: page,
    otherPerson,
    extraPerson,
    testChannel,
    database,
  }) => {
    await insertMessage(database, { channelId: testChannel.id, authorId: otherPerson.id, body: "Oi, pessoal" });
    await insertMessage(database, { channelId: testChannel.id, authorId: extraPerson.id, body: "Bom dia" });
    await openChannel(page, testChannel);
    const history = historyOf(page, testChannel);
    const panel = profilePanel(page);

    await messageAuthor(history, otherPerson).click();

    await expect(panel).toBeVisible();
    await expectProfile(panel, otherPerson);
    await expect(panel.getByRole("button", { name: "Enviar mensagem" })).toBeVisible();

    await messageAuthorAvatar(history, extraPerson).click();
    await expectProfile(panel, extraPerson);
    await expect(panel.getByText(otherPerson.name, { exact: true })).toHaveCount(0);

    await page.getByRole("link", { name: "geral", exact: true }).click();
    await expectGeral(page);
    await expect(panel).toBeHidden();
    await page.goBack();
    await expect(historyOf(page, testChannel)).toBeVisible();
    await expect(panel).toBeHidden();
  });
});
