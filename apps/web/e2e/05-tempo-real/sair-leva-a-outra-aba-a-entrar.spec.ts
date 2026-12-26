// spec: e2e/plans/05-tempo-real.plan.md
// seed: e2e/seed.spec.ts
import { expect, openChannel, realtimeOf, signOut, test } from "../fixtures";

test.describe("Fim da Sessão no tempo real", () => {
  test("sair numa aba leva a outra a Entrar sem ação nela", async ({ loggedInPage: page, person, testChannel: channel }) => {
    const otherTab = await page.context().newPage();
    const otherRealtime = realtimeOf(otherTab);
    await openChannel(otherTab, channel);
    await otherRealtime;
    await openChannel(page, channel);

    await signOut(page, person);

    await expect(page).toHaveURL("/entrar");
    await expect(otherTab).toHaveURL(`/entrar?voltar=${encodeURIComponent(`/canais/${channel.id}`)}`);
  });
});
