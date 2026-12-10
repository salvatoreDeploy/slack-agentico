// spec: e2e/plans/04-conversas-diretas-e-perfis.plan.md
// seed: e2e/seed.spec.ts
import {
  directComposerOf,
  expect,
  expectDirectConversation,
  newConversationButton,
  newConversationDialog,
  tabUntilFocused,
  test,
} from "../fixtures";

test.describe("Abrir uma Conversa direta pela busca", () => {
  test("abre só pelo teclado, com o botão da seção, as setas e o Enter", async ({ loggedInPage: page, otherPerson }) => {
    await tabUntilFocused(page, newConversationButton(page), { max: 30 });
    await page.keyboard.press("Enter");
    const dialog = newConversationDialog(page);
    const search = dialog.getByRole("combobox", { name: "Buscar pessoas" });
    await expect(search).toBeFocused();
    await page.keyboard.type(otherPerson.username);
    const option = dialog.getByRole("option", { name: new RegExp(otherPerson.username) });
    await expect(option).toBeVisible();
    await page.keyboard.press("ArrowDown");
    await expect(option).toHaveAttribute("aria-selected", "true");

    await page.keyboard.press("Enter");

    await expectDirectConversation(page, otherPerson);
    await expect(dialog).toBeHidden();
    await expect(directComposerOf(page, otherPerson)).toBeFocused();
  });
});
