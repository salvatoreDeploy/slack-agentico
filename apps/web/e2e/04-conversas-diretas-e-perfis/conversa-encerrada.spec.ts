// spec: e2e/plans/04-conversas-diretas-e-perfis.plan.md
// seed: e2e/seed.spec.ts
import {
  directConversationLink,
  directConversationsSection,
  expect,
  insertMessage,
  messageAuthor,
  removePerson,
  test,
} from "../fixtures";

test.describe("Conversa direta encerrada", () => {
  test("com a outra Pessoa apagada, a Conversa fica só para leitura, com alguém por último na barra lateral", async ({
    loggedInPage: page,
    database,
    person,
    otherPerson,
    extraPerson,
    directConversation,
  }) => {
    const [withOther, closed] = await Promise.all([
      directConversation(person, otherPerson),
      directConversation(person, extraPerson),
    ]);
    for (const conversation of [withOther, closed]) {
      await insertMessage(database, { channelId: conversation.id, authorId: person.id, body: "Oi, tudo bem?" });
    }
    await insertMessage(database, { channelId: closed.id, authorId: extraPerson.id, body: "Tudo, e você?" });
    await removePerson(database, extraPerson);

    await page.goto(`/conversas/${closed.id}`);

    await expect(page.getByRole("heading", { level: 1, name: "alguém", exact: true })).toBeVisible();
    await expect(page.getByRole("banner").getByRole("button")).toHaveCount(0);
    await expect(page.getByRole("main").getByText(`@${extraPerson.username}`)).toHaveCount(0);
    await expect(page).toHaveTitle("alguém · Full Cycle Chat");
    const links = directConversationsSection(page).getByRole("link");
    await expect(links).toHaveCount(2);
    await expect(links.nth(0)).toHaveAccessibleName(otherPerson.name);
    await expect(links.nth(1)).toHaveAccessibleName("alguém");
    await expect(links.nth(1)).toHaveAttribute("aria-current", "page");
    await expect(directConversationLink(page, otherPerson)).not.toHaveAttribute("aria-current");
    const history = page.getByRole("list", { name: "Mensagens com alguém" });
    await expect(history.getByText("Oi, tudo bem?")).toBeVisible();
    await expect(history.getByText("Tudo, e você?")).toHaveCount(0);
    await expect(messageAuthor(history, person)).toBeVisible();
    await expect(
      page.getByText("Esta Pessoa não está mais no Workspace. A conversa fica só para leitura.", { exact: true }),
    ).toBeVisible();
    await expect(page.getByRole("textbox")).toHaveCount(0);
  });
});
