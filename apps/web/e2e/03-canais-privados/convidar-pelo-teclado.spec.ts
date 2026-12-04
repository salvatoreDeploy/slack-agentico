// spec: e2e/plans/03-canais-privados.plan.md
// seed: e2e/seed.spec.ts
import {
  expect,
  historyOf,
  inviteSearch,
  openChannel,
  participantsButton,
  tabUntilFocused,
  test,
} from "../fixtures";

test.describe("Convidar pela lista de Participantes", () => {
  test("convida só pelo teclado, e o Esc fecha o diálogo e devolve o foco à contagem", async ({
    loggedInPage: page,
    person,
    otherPerson,
    extraPerson,
    privateChannel,
  }) => {
    const channel = await privateChannel([person]);
    await openChannel(page, channel);
    const button = participantsButton(page);
    await tabUntilFocused(page, button, { max: 30 });
    await page.keyboard.press("Enter");
    const list = page.getByRole("dialog", { name: `Participantes de #${channel.name}` });
    await tabUntilFocused(page, list.getByRole("button", { name: "Convidar pessoas" }));
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: `Convidar pessoas para #${channel.name}` });
    const search = inviteSearch(dialog);
    await expect(search).toBeFocused();
    for (const invitee of [otherPerson, extraPerson]) {
      await search.fill(invitee.username);
      await expect(dialog.getByRole("option", { name: new RegExp(invitee.username) })).toBeVisible();
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Enter");
      await expect(dialog.getByRole("button", { name: `Tirar ${invitee.name}` })).toBeVisible();
    }
    await tabUntilFocused(page, dialog.getByRole("button", { name: `Tirar ${extraPerson.name}` }));
    await page.keyboard.press("Enter");
    await expect(dialog.getByRole("button", { name: `Tirar ${extraPerson.name}` })).toHaveCount(0);
    await tabUntilFocused(page, dialog.getByRole("button", { name: "Convidar" }));

    await page.keyboard.press("Enter");

    await expect(dialog).toBeHidden();
    await expect(button).toBeFocused();
    await expect(historyOf(page, channel)).toContainText(`@${person.username} convidou @${otherPerson.username}`);
    await page.keyboard.press("Enter");
    await tabUntilFocused(page, list.getByRole("button", { name: "Convidar pessoas" }));
    await page.keyboard.press("Enter");
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(button).toBeFocused();
  });
});
