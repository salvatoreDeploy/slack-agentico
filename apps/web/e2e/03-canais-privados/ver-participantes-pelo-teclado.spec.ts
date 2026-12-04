// spec: e2e/plans/03-canais-privados.plan.md
// seed: e2e/seed.spec.ts
import { expect, openChannel, participantsButton, tabUntilFocused, test } from "../fixtures";

test.describe("Participantes do Canal privado", () => {
  test("a lista abre pelo teclado, o Esc fecha, e o foco volta à contagem", async ({
    loggedInPage: page,
    person,
    otherPerson,
    privateChannel,
  }) => {
    const channel = await privateChannel([person, otherPerson]);
    await openChannel(page, channel);
    const button = participantsButton(page);
    await tabUntilFocused(page, button, { max: 30 });
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: `Participantes de #${channel.name}` });
    await expect(dialog).toBeVisible();

    await page.keyboard.press("Escape");

    await expect(dialog).toBeHidden();
    await expect(button).toBeFocused();
  });
});
