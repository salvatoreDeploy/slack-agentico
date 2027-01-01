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
  test("a Pessoa não vê o próprio Aviso de digitando em outra aba", async ({
    loggedInPage: page,
    browser,
    person,
    otherPerson,
    privateChannel,
  }) => {
    const channel = await privateChannel([person, otherPerson]);
    const otherTab = await page.context().newPage();
    const otherPage = await signInWithRealtime(browser, otherPerson);
    for (const tab of [page, otherTab, otherPage]) {
      const realtime = realtimeOf(tab);
      await openChannel(tab, channel);
      await realtime;
    }
    await composerOf(page, channel).fill("Escrevendo na primeira aba");
    await expect(typingIndicatorOf(otherPage)).toHaveText(`${person.name} está digitando…`);

    await composerOf(otherPage, channel).fill("A outra Pessoa escreve");

    await expect(typingIndicatorOf(otherTab)).toHaveText(`${otherPerson.name} está digitando…`);
    await otherPage.context().close();
  });
});
