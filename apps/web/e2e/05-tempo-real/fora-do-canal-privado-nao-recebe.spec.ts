// spec: e2e/plans/05-tempo-real.plan.md
// seed: e2e/seed.spec.ts
import {
  collectRealtimePayloads,
  expect,
  expectGeral,
  frameWith,
  historyOf,
  openChannel,
  realtimeOf,
  sendFromComposer,
  signIn,
  test,
} from "../fixtures";

test.describe("Mensagens na hora", () => {
  test("quem está fora do Canal privado não recebe a Mensagem dele", async ({
    loggedInPage: page,
    browser,
    person,
    otherPerson,
    extraPerson,
    privateChannel,
  }) => {
    const channel = await privateChannel([person, otherPerson]);
    const shared = await privateChannel([person, extraPerson]);
    const otherContext = await browser.newContext();
    const otherPage = await otherContext.newPage();
    await signIn(otherPage, otherPerson);
    await expectGeral(otherPage);
    const otherRealtime = realtimeOf(otherPage);
    await openChannel(otherPage, channel);
    await otherRealtime;
    const outsiderContext = await browser.newContext();
    const outsiderPage = await outsiderContext.newPage();
    const payloads = collectRealtimePayloads(outsiderPage);
    const outsiderRealtime = realtimeOf(outsiderPage);
    await signIn(outsiderPage, extraPerson);
    await expectGeral(outsiderPage);
    const outsiderSocket = await outsiderRealtime;
    await openChannel(page, channel);

    await sendFromComposer(page, channel, "So para quem participa");

    await expect(historyOf(otherPage, channel).getByRole("listitem").filter({ hasText: "So para quem participa" })).toBeVisible();
    // A Mensagem seguinte, num Canal da terceira Pessoa, chega depois da anterior, se ela chegasse.
    const next = frameWith(outsiderSocket, "A seguinte");
    await openChannel(page, shared);
    await sendFromComposer(page, shared, "A seguinte");
    await next;
    expect((await payloads()).filter((payload) => payload.includes("So para quem participa"))).toEqual([]);
    await otherContext.close();
    await outsiderContext.close();
  });
});
