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
  test("o Aviso de digitando aparece com o nome e some ao enviar", async ({
    loggedInPage: page,
    browser,
    person,
    otherPerson,
    privateChannel,
  }) => {
    const channel = await privateChannel([person, otherPerson]);
    const otherPage = await signInWithRealtime(browser, otherPerson);
    const otherRealtime = realtimeOf(otherPage);
    await openChannel(otherPage, channel);
    await otherRealtime;
    const realtime = realtimeOf(page);
    await openChannel(page, channel);
    await realtime;

    await composerOf(page, channel).fill("Escrevendo uma resposta");

    await expect(typingIndicatorOf(otherPage)).toHaveText(`${person.name} está digitando…`);
    await composerOf(page, channel).press("Enter");
    await expect(typingIndicatorOf(otherPage)).toHaveText("");
    await otherPage.context().close();
  });
});
