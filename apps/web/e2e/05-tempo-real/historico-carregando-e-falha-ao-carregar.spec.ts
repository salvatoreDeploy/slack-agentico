// spec: e2e/plans/05-tempo-real.plan.md
// seed: e2e/seed.spec.ts
import {
  channelIntroOf,
  expect,
  historyScrollerOf,
  holdOlderPages,
  insertMessages,
  numberedMessageOf,
  openChannel,
  test,
  wheelHistoryUntil,
} from "../fixtures";

test.describe("Histórico paginado", () => {
  test("o topo mostra o carregamento e, na falha, Tentar de novo, sem perder as Mensagens mostradas nem o foco", async ({
    loggedInPage: page,
    database,
    person,
    privateChannel,
  }) => {
    const channel = await privateChannel([person]);
    await insertMessages(database, { channelId: channel.id, authorId: person.id, count: 60 });
    const older = await holdOlderPages(page, channel);
    await openChannel(page, channel);
    await expect(numberedMessageOf(page, channel, 11)).toBeAttached();
    await wheelHistoryUntil(page, () => older.requests() > 0);
    await expect(page.getByRole("status", { name: "Carregando mensagens anteriores" })).toBeVisible();

    await older.fail();

    await expect(page.getByRole("alert").filter({ hasText: "Não foi possível carregar as mensagens anteriores." })).toBeVisible();
    await expect(numberedMessageOf(page, channel, 11)).toBeAttached();
    await expect(numberedMessageOf(page, channel, 60)).toBeAttached();
    await expect(channelIntroOf(page, channel)).toHaveCount(0);
    await older.release();
    await page.getByRole("button", { name: "Tentar de novo" }).focus();
    await page.keyboard.press("Enter");
    await expect(numberedMessageOf(page, channel, 10)).toBeAttached();
    // O botão sai com a nova leitura, e o foco fica no Histórico, e não no começo da página.
    await expect(historyScrollerOf(page)).toBeFocused();
  });
});
