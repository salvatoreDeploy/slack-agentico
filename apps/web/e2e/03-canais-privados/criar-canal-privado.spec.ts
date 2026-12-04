// spec: e2e/plans/03-canais-privados.plan.md
// seed: e2e/seed.spec.ts
import { channelsSection, expect, expectChannel, openCreateChannel, privateChannelLink, test } from "../fixtures";

test.describe("Criar Canal privado", () => {
  test("cria o Canal privado pelo Switch, com o cadeado na barra lateral e no cabeçalho", async ({
    loggedInPage: page,
    createdChannelName: name,
  }) => {
    const dialog = await openCreateChannel(page);
    const privateSwitch = dialog.getByRole("switch", { name: "Tornar privado" });
    await expect(privateSwitch).not.toBeChecked();
    await expect(dialog.getByText("Só pessoas convidadas veem e participam de um canal privado.")).toBeVisible();
    await dialog.getByLabel("Nome").fill(name);
    await privateSwitch.click();

    await dialog.getByRole("button", { name: "Criar canal" }).click();
    // O Canal privado abre "Convidar pessoas" em seguida (F03-T06); "Pular" volta à página do Canal.
    await page.getByRole("dialog", { name: `Convidar pessoas para #${name}` }).getByRole("button", { name: "Pular" }).click();

    await expectChannel(page, name);
    await expect(privateChannelLink(page, name)).toHaveAttribute("aria-current", "page");
    await expect(channelsSection(page).getByRole("link", { name: "geral", exact: true })).toBeVisible();
    await expect(page.getByRole("main").locator("header").getByRole("img", { name: "Canal privado" })).toBeVisible();
  });
});
