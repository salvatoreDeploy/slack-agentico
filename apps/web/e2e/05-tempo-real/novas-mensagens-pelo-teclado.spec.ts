// spec: e2e/plans/05-tempo-real.plan.md
// seed: e2e/seed.spec.ts
import {
  composerOf,
  expect,
  messageOf,
  newMessagesPillOf,
  readAboveWithOtherPerson,
  sendFromComposer,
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
    const { otherPage } = await readAboveWithOtherPerson(page, browser, database, channel, otherPerson);
    await sendFromComposer(otherPage, channel, "Chegou enquanto lia");
    await composerOf(page, channel).focus();
    await tabUntilFocused(page, newMessagesPillOf(page), { key: "Shift+Tab", max: 3 });

    await page.keyboard.press("Enter");

    await expect(messageOf(page, channel, "Chegou enquanto lia")).toBeInViewport();
    await expect(composerOf(page, channel)).toBeFocused();
    await expect(newMessagesPillOf(page)).toHaveCount(0);
    await otherPage.context().close();
  });
});
