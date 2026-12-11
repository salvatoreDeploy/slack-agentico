// spec: e2e/plans/04-conversas-diretas-e-perfis.plan.md
// seed: e2e/seed.spec.ts
import AxeBuilder from "@axe-core/playwright";
import { expect, expectProfile, historyOf, insertMessage, messageAuthor, openChannel, profilePanel, test } from "../fixtures";

test.describe("Perfil pelo autor da Mensagem", () => {
  test("o painel de perfil aberto não tem violações do axe-core", async ({
    loggedInPage: page,
    otherPerson,
    testChannel,
    database,
  }) => {
    await insertMessage(database, { channelId: testChannel.id, authorId: otherPerson.id, body: "Oi" });
    await openChannel(page, testChannel);
    await messageAuthor(historyOf(page, testChannel), otherPerson).click();
    await expectProfile(profilePanel(page), otherPerson);

    const results = await new AxeBuilder({ page }).analyze();

    expect(results.violations).toEqual([]);
  });
});
