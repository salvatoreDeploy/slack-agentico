// spec: e2e/plans/05-tempo-real.plan.md
// seed: e2e/seed.spec.ts
import {
  composerOf,
  expect,
  historyOf,
  insertMessage,
  openChannel,
  realtimeOf,
  signInWithRealtime,
  test,
  typingIndicatorOf,
} from "../fixtures";

test.describe("Aviso de digitando", () => {
  test("o Aviso de digitando aparece sem mover o Histórico nem o campo de Mensagem", async ({
    loggedInPage: page,
    browser,
    database,
    person,
    otherPerson,
    privateChannel,
  }) => {
    const channel = await privateChannel([person, otherPerson]);
    await insertMessage(database, { channelId: channel.id, authorId: person.id, body: "A última do Histórico" });
    const otherPage = await signInWithRealtime(browser, otherPerson);
    const otherRealtime = realtimeOf(otherPage);
    await openChannel(otherPage, channel);
    await otherRealtime;
    const realtime = realtimeOf(page);
    await openChannel(page, channel);
    await realtime;
    const lastMessage = historyOf(page, channel).getByRole("listitem").filter({ hasText: "A última do Histórico" });
    const before = [await lastMessage.boundingBox(), await composerOf(page, channel).boundingBox()];

    await composerOf(otherPage, channel).fill("Escrevendo");

    await expect(typingIndicatorOf(page)).toHaveText(`${otherPerson.name} está digitando…`);
    await expect(typingIndicatorOf(page)).toHaveAttribute("aria-live", "polite");
    expect([await lastMessage.boundingBox(), await composerOf(page, channel).boundingBox()]).toEqual(before);
    await otherPage.context().close();
  });
});
