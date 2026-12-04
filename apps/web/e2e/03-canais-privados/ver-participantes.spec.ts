// spec: e2e/plans/03-canais-privados.plan.md
// seed: e2e/seed.spec.ts
import AxeBuilder from "@axe-core/playwright";
import { expect, openChannel, participantsButton, test } from "../fixtures";

test.describe("Participantes do Canal privado", () => {
  test("a contagem abre a lista em ordem de nome, com (você), sem Convidar pessoas e sem violações do axe-core", async ({
    loggedInPage: page,
    person,
    otherPerson,
    privateChannel,
  }) => {
    const channel = await privateChannel([otherPerson, person]);
    await openChannel(page, channel);
    const button = participantsButton(page);
    await expect(button).toHaveAccessibleName("2 participantes");
    await expect(button).toHaveText("2");

    await button.click();

    const dialog = page.getByRole("dialog", { name: `Participantes de #${channel.name}` });
    await expect(dialog).toBeVisible();
    const rows = dialog.getByRole("list", { name: "Participantes" }).getByRole("listitem");
    await expect(rows).toHaveCount(2);
    await expect(rows).toContainText([
      `${person.name} (você)@${person.username}`,
      `${otherPerson.name}@${otherPerson.username}`,
    ]);
    await expect(dialog.getByRole("button", { name: "Convidar pessoas" })).toHaveCount(0);
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });
});
