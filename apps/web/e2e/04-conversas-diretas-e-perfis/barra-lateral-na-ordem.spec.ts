// spec: e2e/plans/04-conversas-diretas-e-perfis.plan.md
// seed: e2e/seed.spec.ts
import {
  directConversationLink,
  directConversationsSection,
  expect,
  expectDirectConversation,
  insertMessage,
  test,
} from "../fixtures";

test.describe("Conversas diretas na barra lateral", () => {
  test("as linhas vêm na ordem, a Conversa consigo mesma em primeiro, e a aberta fica destacada", async ({
    loggedInPage: page,
    database,
    person,
    otherPerson,
    extraPerson,
    directConversation,
  }) => {
    const [, , withOther] = await Promise.all(
      [extraPerson, person, otherPerson].map(async (other) => {
        const conversation = await directConversation(person, other);
        await insertMessage(database, { channelId: conversation.id, authorId: person.id, body: "Oi" });
        return conversation;
      }),
    );

    await page.goto(`/conversas/${withOther.id}`);

    await expectDirectConversation(page, otherPerson);
    const links = directConversationsSection(page).getByRole("link");
    await expect(links).toHaveCount(3);
    await expect(links.nth(0)).toHaveAccessibleName(`${person.name} (você)`);
    await expect(links.nth(1)).toHaveAccessibleName(otherPerson.name);
    await expect(links.nth(2)).toHaveAccessibleName(extraPerson.name);
    await expect(directConversationLink(page, otherPerson)).toHaveAttribute("aria-current", "page");
    await expect(directConversationLink(page, person, { isSelf: true })).not.toHaveAttribute("aria-current");
    await expect(directConversationsSection(page).getByRole("listitem").last()).toHaveText("Nova conversa");
  });
});
