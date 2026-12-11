// spec: e2e/plans/04-conversas-diretas-e-perfis.plan.md
// seed: e2e/seed.spec.ts
import {
  directComposerOf,
  expect,
  expectDirectConversation,
  expectProfile,
  historyOf,
  insertMessage,
  messageAuthor,
  openChannel,
  profilePanel,
  test,
} from "../fixtures";

test.describe("Perfil pelo autor da Mensagem", () => {
  test("o próprio perfil abre a Conversa consigo mesma", async ({
    loggedInPage: page,
    person,
    testChannel,
    database,
  }) => {
    await insertMessage(database, { channelId: testChannel.id, authorId: person.id, body: "Minha Mensagem" });
    await openChannel(page, testChannel);
    await messageAuthor(historyOf(page, testChannel), person).click();
    const panel = profilePanel(page);
    await expectProfile(panel, person);

    await panel.getByRole("button", { name: "Enviar mensagem" }).click();

    await expectDirectConversation(page, person, { isSelf: true });
    await expect(panel).toBeHidden();
    await expect(directComposerOf(page, person, { isSelf: true })).toBeFocused();
  });
});
