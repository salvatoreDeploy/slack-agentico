// spec: e2e/plans/05-tempo-real.plan.md
// seed: e2e/seed.spec.ts
import {
  composerOf,
  expect,
  historyOf,
  insertMessages,
  newMessagesPillOf,
  openChannel,
  readAboveInChannel,
  realtimeOf,
  sendFromComposer,
  signInWithRealtime,
  tabUntilFocused,
  test,
} from "../fixtures";

test.describe("Novas mensagens", () => {
  test("a pílula é alcançada por Tab e leva ao fim com Enter", async ({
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
    await composerOf(page, channel).focus();
    await tabUntilFocused(page, newMessagesPillOf(page), { key: "Shift+Tab", max: 3 });

    await page.keyboard.press("Enter");

    await expect(historyOf(page, channel).getByRole("listitem").filter({ hasText: "Chegou enquanto lia" })).toBeInViewport();
    await expect(composerOf(page, channel)).toBeFocused();
    await expect(newMessagesPillOf(page)).toHaveCount(0);
    await otherPage.context().close();
  });
});
