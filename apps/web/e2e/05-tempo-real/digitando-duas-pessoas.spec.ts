// spec: e2e/plans/05-tempo-real.plan.md
// seed: e2e/seed.spec.ts
import {
  composerOf,
  expect,
  openChannel,
  realtimeOf,
  signInWithRealtime,
  test,
  typingIndicatorOf,
} from "../fixtures";

test.describe("Aviso de digitando", () => {
  test("duas Pessoas escrevendo aparecem pelo nome", async ({
    loggedInPage: page,
    browser,
    person,
    otherPerson,
    extraPerson,
    privateChannel,
  }) => {
    const channel = await privateChannel([person, otherPerson, extraPerson]);
    const writers = [
      await signInWithRealtime(browser, otherPerson),
      await signInWithRealtime(browser, extraPerson),
    ];
    for (const writer of writers) {
      const realtime = realtimeOf(writer);
      await openChannel(writer, channel);
      await realtime;
    }
    const realtime = realtimeOf(page);
    await openChannel(page, channel);
    await realtime;

    await composerOf(writers[0], channel).fill("Primeira resposta");
    await expect(typingIndicatorOf(page)).toHaveText(`${otherPerson.name} está digitando…`);
    await composerOf(writers[1], channel).fill("Segunda resposta");

    await expect(typingIndicatorOf(page)).toHaveText(`${otherPerson.name} e ${extraPerson.name} estão digitando…`);
    for (const writer of writers) {
      await writer.context().close();
    }
  });
});
