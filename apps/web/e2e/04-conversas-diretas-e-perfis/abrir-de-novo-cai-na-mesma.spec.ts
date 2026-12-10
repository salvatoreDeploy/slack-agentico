// spec: e2e/plans/04-conversas-diretas-e-perfis.plan.md
// seed: e2e/seed.spec.ts
import {
  directHistoryOf,
  expect,
  expectDirectConversation,
  insertMessage,
  openNewConversation,
  searchConversation,
  test,
} from "../fixtures";

test.describe("Abrir uma Conversa direta pela busca", () => {
  test("abrir de novo pela busca cai na Conversa direta que já existe, com o histórico", async ({
    loggedInPage: page,
    person,
    otherPerson,
    database,
    directConversation,
  }) => {
    const conversation = await directConversation(otherPerson, person);
    await insertMessage(database, { channelId: conversation.id, authorId: otherPerson.id, body: "Mensagem de antes" });
    const dialog = await openNewConversation(page);
    const option = await searchConversation(dialog, otherPerson);

    await option.click();

    await expectDirectConversation(page, otherPerson);
    await expect(page).toHaveURL(new RegExp(`/conversas/${conversation.id}$`));
    await expect(directHistoryOf(page, otherPerson).getByRole("listitem").filter({ hasText: "Mensagem de antes" })).toBeVisible();
  });
});
