// spec: e2e/plans/04-conversas-diretas-e-perfis.plan.md
// seed: e2e/seed.spec.ts
import {
  channelsSection,
  directConversationLink,
  expect,
  expectDirectConversation,
  expectGeral,
  openNewConversation,
  searchConversation,
  test,
} from "../fixtures";

test.describe("Conversas diretas na barra lateral", () => {
  test("a Conversa aberta e vazia aparece destacada e some quando a Pessoa sai sem escrever", async ({
    loggedInPage: page,
    otherPerson,
  }) => {
    const dialog = await openNewConversation(page);
    await (await searchConversation(dialog, otherPerson)).click();
    await expectDirectConversation(page, otherPerson);
    const link = directConversationLink(page, otherPerson);
    await expect(link).toHaveAttribute("aria-current", "page");

    await channelsSection(page).getByRole("link", { name: "geral", exact: true }).click();

    await expectGeral(page);
    await expect(link).toHaveCount(0);
  });
});
