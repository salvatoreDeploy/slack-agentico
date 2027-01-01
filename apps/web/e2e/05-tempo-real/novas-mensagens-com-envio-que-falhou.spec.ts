// spec: e2e/plans/05-tempo-real.plan.md
// seed: e2e/seed.spec.ts
import {
  expect,
  failSends,
  failureOf,
  newMessagesPillOf,
  readAboveWithOtherPerson,
  sendFromComposer,
  test,
} from "../fixtures";

test.describe("Novas mensagens", () => {
  test("a pílula aparece mesmo com uma Mensagem desta aba que não foi enviada no fim", async ({
    loggedInPage: page,
    browser,
    database,
    person,
    otherPerson,
    privateChannel,
  }) => {
    const channel = await privateChannel([person, otherPerson]);
    const { otherPage, reading } = await readAboveWithOtherPerson(page, browser, database, channel, otherPerson);
    await failSends(page, channel);
    await expect(failureOf(await sendFromComposer(page, channel, "Não saiu"))).toBeVisible();
    await reading.scrollIntoViewIfNeeded();

    await sendFromComposer(otherPage, channel, "Chegou enquanto lia");

    await expect(newMessagesPillOf(page)).toBeVisible();
    await otherPage.context().close();
  });
});
