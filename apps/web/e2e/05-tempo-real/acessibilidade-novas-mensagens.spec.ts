// spec: e2e/plans/05-tempo-real.plan.md
// seed: e2e/seed.spec.ts
import AxeBuilder from "@axe-core/playwright";
import {
  expect,
  insertMessages,
  newMessagesPillOf,
  openChannel,
  readAboveInChannel,
  realtimeOf,
  sendFromComposer,
  signInWithRealtime,
  test,
} from "../fixtures";

test.describe("Acessibilidade", () => {
  test("o Canal com a pílula Novas mensagens não tem violações do axe-core", async ({
    loggedInPage: page,
    browser,
    database,
    person,
    otherPerson,
    privateChannel,
  }) => {
    const channel = await privateChannel([person, otherPerson]);
    await insertMessages(database, { channelId: channel.id, authorId: otherPerson.id, count: 60 });
    const otherPage = await signInWithRealtime(browser, otherPerson);
    const otherRealtime = realtimeOf(otherPage);
    await openChannel(otherPage, channel);
    await otherRealtime;
    await readAboveInChannel(page, channel);
    await sendFromComposer(otherPage, channel, "Chegou enquanto lia");
    await expect(newMessagesPillOf(page)).toBeVisible();

    const results = await new AxeBuilder({ page }).analyze();

    expect(results.violations).toEqual([]);
    await otherPage.context().close();
  });
});
