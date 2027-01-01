// spec: e2e/plans/05-tempo-real.plan.md
// seed: e2e/seed.spec.ts
import AxeBuilder from "@axe-core/playwright";
import {
  composerOf,
  expect,
  openChannel,
  realtimeOf,
  signInWithRealtime,
  test,
  typingIndicatorOf,
} from "../fixtures";

test.describe("Acessibilidade", () => {
  test("a Conversa com o Aviso de digitando não tem violações do axe-core", async ({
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
    await composerOf(otherPage, channel).fill("Escrevendo");
    await expect(typingIndicatorOf(page)).toHaveText(`${otherPerson.name} está digitando…`);

    const results = await new AxeBuilder({ page }).analyze();

    expect(results.violations).toEqual([]);
    await otherPage.context().close();
  });
});
