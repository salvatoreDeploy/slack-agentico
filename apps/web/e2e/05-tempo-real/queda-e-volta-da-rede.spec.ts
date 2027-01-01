// spec: e2e/plans/05-tempo-real.plan.md
// seed: e2e/seed.spec.ts
import {
  composerOf,
  connectionBannerOf,
  controlNetwork,
  expect,
  expectGeral,
  failureOf,
  historyOf,
  openChannel,
  realtimeOf,
  RECONNECT_TIMEOUT_MS,
  retryOf,
  sendFromComposer,
  signIn,
  test,
} from "../fixtures";

test.describe("Queda e reconexão", () => {
  test("a faixa de conexão aparece depois de 2 segundos de queda, sem mover o foco, e some ao reconectar", async ({
    page,
    person,
    privateChannel,
  }) => {
    const channel = await privateChannel([person]);
    const network = await controlNetwork(page);
    await signIn(page, person);
    await expectGeral(page);
    const realtime = realtimeOf(page);
    await openChannel(page, channel);
    await realtime;
    const composer = composerOf(page, channel);
    await composer.focus();
    const banner = connectionBannerOf(page);
    const cutAt = Date.now();

    await network.cut();

    await expect(banner).toHaveCount(0);
    await expect(banner).toBeVisible();
    expect(Date.now() - cutAt).toBeGreaterThanOrEqual(2_000);
    await expect(composer).toBeFocused();
    const item = await sendFromComposer(page, channel, "Enviada sem rede");
    await expect(failureOf(item)).toBeVisible();
    await expect(retryOf(item)).toBeVisible();
    await network.restore();
    await expect(banner).toHaveCount(0, { timeout: RECONNECT_TIMEOUT_MS });
  });

  test("a Mensagem enviada durante a queda aparece uma vez quando a rede volta", async ({
    loggedInPage: page,
    browser,
    person,
    otherPerson,
    privateChannel,
  }) => {
    const channel = await privateChannel([person, otherPerson]);
    const context = await browser.newContext();
    const otherPage = await context.newPage();
    const network = await controlNetwork(otherPage);
    await signIn(otherPage, otherPerson);
    await expectGeral(otherPage);
    const realtime = realtimeOf(otherPage);
    await openChannel(otherPage, channel);
    await realtime;
    const banner = connectionBannerOf(otherPage);
    await network.cut();
    await expect(banner).toBeVisible();
    await openChannel(page, channel);
    await sendFromComposer(page, channel, "Enviada durante a queda");

    await network.restore();

    await expect(banner).toHaveCount(0, { timeout: RECONNECT_TIMEOUT_MS });
    await expect(
      historyOf(otherPage, channel).getByRole("listitem").filter({ hasText: "Enviada durante a queda" }),
    ).toHaveCount(1);
    await context.close();
  });
});
