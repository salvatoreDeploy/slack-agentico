// spec: e2e/plans/05-tempo-real.plan.md
// seed: e2e/seed.spec.ts
import {
  expect,
  historyScrollerOf,
  insertMessages,
  numberedMessageOf,
  openChannel,
  tabUntilFocused,
  test,
} from "../fixtures";

test.describe("Histórico paginado", () => {
  test("o Home no Histórico carrega as Mensagens anteriores", async ({
    loggedInPage: page,
    database,
    person,
    privateChannel,
  }) => {
    const channel = await privateChannel([person]);
    await insertMessages(database, { channelId: channel.id, authorId: person.id, count: 60 });
    await openChannel(page, channel);
    await expect(numberedMessageOf(page, channel, 11)).toBeAttached();
    // O Tab parte do cabeçalho da Conversa, logo antes do Histórico.
    await page.getByRole("heading", { name: channel.name }).click();
    await tabUntilFocused(page, historyScrollerOf(page));

    await page.keyboard.press("Home");

    await expect(numberedMessageOf(page, channel, 10)).toBeAttached();
  });
});
