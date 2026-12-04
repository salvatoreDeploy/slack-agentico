// spec: e2e/plans/03-canais-privados.plan.md
// seed: e2e/seed.spec.ts
import { expect, inviteSearch, openChannel, openInvite, test } from "../fixtures";

test.describe("Convidar pela lista de Participantes", () => {
  test("um termo que não casa com ninguém mostra Ninguém encontrado", async ({
    loggedInPage: page,
    person,
    privateChannel,
  }) => {
    const channel = await privateChannel([person]);
    await openChannel(page, channel);
    const dialog = await openInvite(page, channel);

    await inviteSearch(dialog).fill("zzninguemzz");

    await expect(dialog.getByRole("status")).toHaveText("Ninguém encontrado com esse nome ou @usuário.");
    await expect(dialog.getByRole("listbox", { name: "Pessoas encontradas" })).toBeHidden();
  });
});
