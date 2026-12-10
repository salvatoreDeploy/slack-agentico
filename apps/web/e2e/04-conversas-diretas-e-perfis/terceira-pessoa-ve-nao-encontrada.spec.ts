// spec: e2e/plans/04-conversas-diretas-e-perfis.plan.md
// seed: e2e/seed.spec.ts
import { expectNotFound, test } from "../fixtures";

test.describe("Abrir uma Conversa direta pela busca", () => {
  test("quem não participa da Conversa direta vê Conversa não encontrada, pelos dois endereços", async ({
    loggedInPage: page,
    otherPerson,
    extraPerson,
    directConversation,
  }) => {
    const conversation = await directConversation(otherPerson, extraPerson);

    await page.goto(`/conversas/${conversation.id}`);

    await expectNotFound(page);
    await page.goto(`/canais/${conversation.id}`);
    await expectNotFound(page);
  });
});
