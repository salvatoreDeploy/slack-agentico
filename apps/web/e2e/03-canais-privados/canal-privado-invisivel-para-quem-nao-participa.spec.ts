// spec: e2e/plans/03-canais-privados.plan.md
// seed: e2e/seed.spec.ts
import { expect, expectNotFound, test } from "../fixtures";

test.describe("Canal privado", () => {
  test("quem não participa não o vê na barra lateral, e o endereço mostra a Conversa não encontrada", async ({
    loggedInPage: page,
    otherPerson,
    privateChannel,
  }) => {
    const channel = await privateChannel([otherPerson]);

    await page.goto(`/canais/${channel.id}`);

    await expectNotFound(page);
    await expect(page.getByRole("region", { name: "Canais" }).getByText(channel.name)).toHaveCount(0);
  });
});
