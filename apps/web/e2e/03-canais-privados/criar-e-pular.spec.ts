// spec: e2e/plans/03-canais-privados.plan.md
// seed: e2e/seed.spec.ts
import { CHANNEL_ID_PATTERN, expect, openCreateChannel, participantsButton, test } from "../fixtures";

test.describe("Convidar logo depois de criar", () => {
  test("cria e pula, e o Canal fica só com quem o criou, sem Aviso", async ({
    loggedInPage: page,
    createdChannelName: name,
  }) => {
    const dialog = await openCreateChannel(page);
    await dialog.getByLabel("Nome").fill(name);
    await dialog.getByRole("switch", { name: "Tornar privado" }).click();
    await dialog.getByRole("button", { name: "Criar canal" }).click();
    const invite = page.getByRole("dialog", { name: `Convidar pessoas para #${name}` });
    await expect(invite).toBeVisible();

    await invite.getByRole("button", { name: "Pular" }).click();

    await expect(invite).toBeHidden();
    await expect(page).toHaveURL(new RegExp(`/canais/${CHANNEL_ID_PATTERN}$`));
    await expect(participantsButton(page)).toHaveAccessibleName("1 participante");
    await expect(page.getByRole("list", { name: `Mensagens de #${name}` }).getByRole("listitem")).toHaveCount(0);
  });
});
