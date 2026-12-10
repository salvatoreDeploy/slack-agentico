// spec: e2e/plans/04-conversas-diretas-e-perfis.plan.md
// seed: e2e/seed.spec.ts
import { expect, expectChannel, expectDirectConversation, test } from "../fixtures";

test.describe("Abrir uma Conversa direta pela busca", () => {
  test("o endereço de um tipo de Conversa aberto como o outro leva ao endereço certo", async ({
    loggedInPage: page,
    person,
    otherPerson,
    testChannel,
    directConversation,
  }) => {
    const conversation = await directConversation(person, otherPerson);

    await page.goto(`/canais/${conversation.id}`);

    await expect(page).toHaveURL(new RegExp(`/conversas/${conversation.id}$`));
    await expectDirectConversation(page, otherPerson);
    await page.goto(`/conversas/${testChannel.id}`);
    await expect(page).toHaveURL(new RegExp(`/canais/${testChannel.id}$`));
    await expectChannel(page, testChannel.name);
  });
});
