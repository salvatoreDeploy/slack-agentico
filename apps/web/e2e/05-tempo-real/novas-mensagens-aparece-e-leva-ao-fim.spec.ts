// spec: e2e/plans/05-tempo-real.plan.md
// seed: e2e/seed.spec.ts
import {
  expect,
  historyOf,
  insertMessages,
  newMessagesPillOf,
  openChannel,
  readAboveInChannel,
  realtimeOf,
  sendFromComposer,
  signInWithRealtime,
  test,
} from "../fixtures";

test.describe("Novas mensagens", () => {
  test("lendo acima, a Mensagem de outra Pessoa não mexe na tela e mostra a pílula, que leva ao fim", async ({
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
    const reading = await readAboveInChannel(page, channel);
    const before = await reading.boundingBox();

    await sendFromComposer(otherPage, channel, "Chegou enquanto lia");

    const arrived = historyOf(page, channel).getByRole("listitem").filter({ hasText: "Chegou enquanto lia" });
    await expect(arrived).toBeAttached();
    await expect(newMessagesPillOf(page)).toHaveText("Novas mensagens");
    expect(await reading.boundingBox()).toEqual(before);
    await newMessagesPillOf(page).click();
    await expect(arrived).toBeInViewport();
    await expect(newMessagesPillOf(page)).toHaveCount(0);
    await otherPage.context().close();
  });
});
