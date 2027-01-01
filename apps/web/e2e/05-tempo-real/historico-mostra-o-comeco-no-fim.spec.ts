// spec: e2e/plans/05-tempo-real.plan.md
// seed: e2e/seed.spec.ts
import {
  channelIntroOf,
  expect,
  holdOlderPages,
  insertMessages,
  numberedMessageOf,
  openChannel,
  test,
  wheelHistoryUntil,
} from "../fixtures";

test.describe("Histórico paginado", () => {
  test("o começo do Canal só aparece depois da última página", async ({
    loggedInPage: page,
    database,
    person,
    privateChannel,
  }) => {
    const channel = await privateChannel([person]);
    await insertMessages(database, { channelId: channel.id, authorId: person.id, count: 60 });
    const older = await holdOlderPages(page, channel);
    await older.release();
    await openChannel(page, channel);
    await expect(numberedMessageOf(page, channel, 11)).toBeAttached();
    await expect(channelIntroOf(page, channel)).toHaveCount(0);

    await wheelHistoryUntil(page, () => channelIntroOf(page, channel).isVisible());

    await expect(numberedMessageOf(page, channel, 1)).toBeAttached();
    await wheelHistoryUntil(page, () => true);
    expect(older.requests()).toBe(1);
  });
});
