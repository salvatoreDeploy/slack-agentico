// spec: e2e/plans/04-conversas-diretas-e-perfis.plan.md
// seed: e2e/seed.spec.ts
import AxeBuilder from "@axe-core/playwright";
import { expect, expectDirectConversation, insertMessage, test } from "../fixtures";

test.describe("Abrir uma Conversa direta pela busca", () => {
  test("a Conversa direta com Mensagens não tem violações do axe-core", async ({
    loggedInPage: page,
    person,
    otherPerson,
    database,
    directConversation,
  }) => {
    const conversation = await directConversation(person, otherPerson);
    await insertMessage(database, { channelId: conversation.id, authorId: otherPerson.id, body: "Oi, tudo bem?" });
    await page.goto(`/conversas/${conversation.id}`);
    await expectDirectConversation(page, otherPerson);

    const results = await new AxeBuilder({ page }).analyze();

    expect(results.violations).toEqual([]);
  });
});
