// spec: e2e/plans/03-canais-privados.plan.md
// seed: e2e/seed.spec.ts
import { addChannelButton, expect, expectChannel, tabUntilFocused, test } from "../fixtures";

test.describe("Criar Canal privado", () => {
  test("cria o Canal privado só pelo teclado", async ({ loggedInPage: page, createdChannelName: name }) => {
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

    await expectChannel(page, name);
    await expect(
      page.getByRole("region", { name: "Canais" }).getByRole("link", { name: `Canal privado ${name}`, exact: true }),
    ).toBeVisible();
  });
});
