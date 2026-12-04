// spec: e2e/plans/03-canais-privados.plan.md
// seed: e2e/seed.spec.ts
import { addChannelButton, CHANNEL_ID_PATTERN, expect, expectChannel, privateChannelLink, tabUntilFocused, test } from "../fixtures";

test.describe("Criar Canal privado", () => {
  test("cria o Canal privado e pula o Convite só pelo teclado, e o foco vai ao campo de Mensagem", async ({ loggedInPage: page, createdChannelName: name }) => {
    await tabUntilFocused(page, addChannelButton(page), { max: 30 });
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Criar canal" });
    await expect(dialog.getByLabel("Nome")).toBeFocused();
    await page.keyboard.type(name);
    const privateSwitch = dialog.getByRole("switch", { name: "Tornar privado" });
    await tabUntilFocused(page, privateSwitch);
    await page.keyboard.press("Space");
    await expect(privateSwitch).toBeChecked();
    await tabUntilFocused(page, dialog.getByRole("button", { name: "Criar canal" }));
    await page.keyboard.press("Enter");
    const invite = page.getByRole("dialog", { name: `Convidar pessoas para #${name}` });
    await expect(invite.getByRole("combobox", { name: "Buscar pessoas" })).toBeFocused();
    await tabUntilFocused(page, invite.getByRole("button", { name: "Pular" }));

    await page.keyboard.press("Enter");

    await expect(invite).toBeHidden();
    await expect(page).toHaveURL(new RegExp(`/canais/${CHANNEL_ID_PATTERN}$`));
    await expectChannel(page, name);
    await expect(privateChannelLink(page, name)).toBeVisible();
    await expect(page.getByRole("textbox", { name: `Mensagem para #${name}` })).toBeFocused();
  });
});
