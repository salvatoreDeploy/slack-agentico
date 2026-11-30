// spec: e2e/plans/03-canais-privados.plan.md
// seed: e2e/seed.spec.ts
import { expect, expectChannel, openCreateChannel, test } from "../fixtures";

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

    await expectChannel(page, name);
    const channels = page.getByRole("region", { name: "Canais" });
    await expect(channels.getByRole("link", { name: `Canal privado ${name}`, exact: true })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(channels.getByRole("link", { name: "geral", exact: true })).toBeVisible();
    await expect(page.getByRole("main").locator("header").getByRole("img", { name: "Canal privado" })).toBeVisible();
  });
});
