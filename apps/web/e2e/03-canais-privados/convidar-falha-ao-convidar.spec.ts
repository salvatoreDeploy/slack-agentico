// spec: e2e/plans/03-canais-privados.plan.md
// seed: e2e/seed.spec.ts
import {
  choosePerson,
  expect,
  openChannel,
  openInvite,
  routeInviteActions,
  test,
} from "../fixtures";

test.describe("Convidar pela lista de Participantes", () => {
  test("o botão fica ocupado durante o Convite, e a falha mantém o diálogo com as fichas", async ({
    loggedInPage: page,
    person,
    otherPerson,
    privateChannel,
  }) => {
    const channel = await privateChannel([person]);
    await openChannel(page, channel);
    const dialog = await openInvite(page, channel);
    await choosePerson(dialog, otherPerson);
    let release: () => void = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await routeInviteActions(page, channel, {
      invite: async (route) => {
        await held;
        await route.abort();
      },
    });
    const invite = dialog.getByRole("button", { name: "Convidar" });

    await invite.click();

    await expect(invite).toHaveAttribute("aria-busy", "true");
    release();
    await expect(dialog.getByRole("alert")).toHaveText("Não foi possível convidar as pessoas. Tente de novo.");
    await expect(invite).not.toHaveAttribute("aria-busy");
    await expect(dialog.getByRole("button", { name: `Tirar ${otherPerson.name}` })).toBeVisible();
  });
});
