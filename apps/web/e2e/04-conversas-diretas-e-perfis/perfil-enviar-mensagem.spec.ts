// spec: e2e/plans/04-conversas-diretas-e-perfis.plan.md
// seed: e2e/seed.spec.ts
import {
  DIRECT_CONVERSATION_PATH,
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
  test("Enviar mensagem leva à Conversa direta que já existe, fecha o painel e leva o foco ao campo", async ({
    loggedInPage: page,
    person,
    otherPerson,
    testChannel,
    database,
    directConversation,
  }) => {
    const conversation = await directConversation(person, otherPerson);
    await insertMessage(database, { channelId: conversation.id, authorId: otherPerson.id, body: "Conversa antiga" });
    await insertMessage(database, { channelId: testChannel.id, authorId: otherPerson.id, body: "Oi, pessoal" });
    await openChannel(page, testChannel);
    await messageAuthor(historyOf(page, testChannel), otherPerson).click();
    const panel = profilePanel(page);
    await expectProfile(panel, otherPerson);

    await panel.getByRole("button", { name: "Enviar mensagem" }).click();

    await expectDirectConversation(page, otherPerson);
    expect(page.url().match(DIRECT_CONVERSATION_PATH)?.[1]).toBe(conversation.id);
    await expect(panel).toBeHidden();
    await expect(directComposerOf(page, otherPerson)).toBeFocused();
    await expect(page.getByText("Conversa antiga")).toBeVisible();
  });

  test("Enviar mensagem no perfil da outra Pessoa da Conversa direta aberta fecha o painel", async ({
    loggedInPage: page,
    person,
    otherPerson,
    database,
    directConversation,
  }) => {
    const conversation = await directConversation(person, otherPerson);
    await insertMessage(database, { channelId: conversation.id, authorId: otherPerson.id, body: "Oi" });
    await page.goto(`/conversas/${conversation.id}`);
    await expectDirectConversation(page, otherPerson);
    await messageAuthor(page.getByRole("list", { name: `Mensagens com ${otherPerson.name}` }), otherPerson).click();
    const panel = profilePanel(page);
    await expectProfile(panel, otherPerson);

    await panel.getByRole("button", { name: "Enviar mensagem" }).click();

    await expect(panel).toBeHidden();
    await expect(page).toHaveURL(`/conversas/${conversation.id}`);
    await expect(directComposerOf(page, otherPerson)).toBeFocused();
  });
});
