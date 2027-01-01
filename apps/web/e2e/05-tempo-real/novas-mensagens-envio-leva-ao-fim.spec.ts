// spec: e2e/plans/05-tempo-real.plan.md
// seed: e2e/seed.spec.ts
import {
  expect,
  historyOf,
  insertMessages,
  newMessagesPillOf,
  readAboveInChannel,
  sendFromComposer,
  test,
} from "../fixtures";

test.describe("Novas mensagens", () => {
  test("a Mensagem enviada nesta aba leva ao fim sem a pílula, e a outra aba mostra a pílula", async ({
    loggedInPage: page,
    database,
    person,
    privateChannel,
  }) => {
    const channel = await privateChannel([person]);
    await insertMessages(database, { channelId: channel.id, authorId: person.id, count: 60 });
    const otherTab = await page.context().newPage();
    await readAboveInChannel(otherTab, channel);
    await readAboveInChannel(page, channel);

    const sent = await sendFromComposer(page, channel, "Enviada lendo acima");

    await expect(sent).toBeInViewport();
    await expect(historyOf(otherTab, channel).getByRole("listitem").filter({ hasText: "Enviada lendo acima" })).toBeAttached();
    await expect(newMessagesPillOf(otherTab)).toBeVisible();
    await expect(newMessagesPillOf(page)).toHaveCount(0);
    await otherTab.close();
  });
});
