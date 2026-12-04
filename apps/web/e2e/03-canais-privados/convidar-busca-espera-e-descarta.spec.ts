// spec: e2e/plans/03-canais-privados.plan.md
// seed: e2e/seed.spec.ts
import { expect, inviteResults, inviteSearch, openChannel, openInvite, routeInviteActions, test } from "../fixtures";

test.describe("Convidar pela lista de Participantes", () => {
  test("digitando sem pausa, sai uma busca só, depois da espera", async ({
    loggedInPage: page,
    person,
    otherPerson,
    privateChannel,
  }) => {
    const channel = await privateChannel([person]);
    await openChannel(page, channel);
    const dialog = await openInvite(page, channel);
    const searches: string[] = [];
    await routeInviteActions(page, channel, {
      search: async (route) => {
        searches.push(route.request().postData() ?? "");
        await route.continue();
      },
    });

    await inviteSearch(dialog).pressSequentially(otherPerson.username, { delay: 30 });

    await expect(inviteResults(dialog).filter({ hasText: `@${otherPerson.username}` })).toHaveCount(1);
    expect(searches).toHaveLength(1);
    expect(searches[0]).toContain(otherPerson.username);
  });

  test("a resposta de uma busca que ficou para trás não troca os resultados da mais nova", async ({
    loggedInPage: page,
    person,
    otherPerson,
    privateChannel,
  }) => {
    const channel = await privateChannel([person]);
    await openChannel(page, channel);
    const dialog = await openInvite(page, channel);
    let releaseFirst: () => void = () => {};
    const firstHeld = new Promise<void>((resolve) => (releaseFirst = resolve));
    let firstDone: () => void = () => {};
    const firstAnswered = new Promise<void>((resolve) => (firstDone = resolve));
    let count = 0;
    await routeInviteActions(page, channel, {
      search: async (route) => {
        if (++count === 1) {
          await firstHeld;
          await route.continue();
          firstDone();
          return;
        }
        await route.continue();
      },
    });
    await inviteSearch(dialog).fill(otherPerson.username);
    await expect.poll(() => count).toBe(1);
    await inviteSearch(dialog).fill("zzninguemzz");

    releaseFirst();
    await firstAnswered;

    await expect(dialog.getByRole("status")).toHaveText("Ninguém encontrado com esse nome ou @usuário.");
    await expect(inviteResults(dialog)).toHaveCount(0);
  });
});
