// spec: e2e/plans/05-tempo-real.plan.md
// seed: e2e/seed.spec.ts
import {
  expect,
  historyScrollerOf,
  newMessagesPillOf,
  readAboveWithOtherPerson,
  sendFromComposer,
  test,
} from "../fixtures";

test.describe("Novas mensagens", () => {
  test("a pílula some quando a lista chega ao fim pela rolagem", async ({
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
    await expect(newMessagesPillOf(page)).toBeVisible();

    await historyScrollerOf(page).hover();
    await page.mouse.wheel(0, 10_000);

    await expect(newMessagesPillOf(page)).toHaveCount(0);
    await otherPage.context().close();
  });
});
