// spec: e2e/plans/05-tempo-real.plan.md
// seed: e2e/seed.spec.ts
import {
  expect,
  holdOlderPages,
  insertMessages,
  numberedMessageOf,
  openChannel,
  test,
  wheelHistoryUntil,
} from "../fixtures";

test.describe("Histórico paginado", () => {
  test("rolar até o topo carrega as Mensagens anteriores sem mover a que estava na tela", async ({
    loggedInPage: page,
    database,
    person,
    privateChannel,
  }) => {
    const channel = await privateChannel([person]);
    await insertMessages(database, { channelId: channel.id, authorId: person.id, count: 60 });
    const older = await holdOlderPages(page, channel);
    await openChannel(page, channel);
    const oldestShown = numberedMessageOf(page, channel, 11);
    await expect(oldestShown).toBeAttached();
    await expect(numberedMessageOf(page, channel, 10)).toHaveCount(0);
    await wheelHistoryUntil(page, () => older.requests() > 0);
    const before = await oldestShown.boundingBox();

    await older.release();

    await expect(numberedMessageOf(page, channel, 10)).toBeAttached();
    expect(await oldestShown.boundingBox()).toEqual(before);
  });
});
