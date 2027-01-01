// spec: e2e/plans/05-tempo-real.plan.md
// seed: e2e/seed.spec.ts
import type { Browser, Page } from "@playwright/test";
import {
  channelsSection,
  choosePerson,
  directComposerOf,
  directConversationLink,
  directConversationsSection,
  directHistoryOf,
  expect,
  expectDirectConversation,
  expectGeral,
  historyOf,
  insertMessage,
  openChannel,
  openCreateChannel,
  openInvite,
  openNewConversation,
  privateChannelLink,
  realtimeOf,
  searchConversation,
  signIn,
  test,
  type TestPerson,
} from "../fixtures";

/** Entra como a Pessoa num contexto novo e espera a casca com o tempo real pronto. */
async function signedInWithRealtime(browser: Browser, person: TestPerson): Promise<Page> {
  const context = await browser.newContext();
  const page = await context.newPage();
  const realtime = realtimeOf(page);
  await signIn(page, person);
  await expectGeral(page);
  await realtime;
  return page;
}

test.describe("Barra lateral na hora", () => {
  test("o Canal público criado aparece na barra lateral da outra Pessoa", async ({
    loggedInPage: page,
    browser,
    otherPerson,
    createdChannelName: name,
  }) => {
    const otherPage = await signedInWithRealtime(browser, otherPerson);
    const dialog = await openCreateChannel(page);
    await dialog.getByLabel("Nome").fill(name);

    await dialog.getByRole("button", { name: "Criar canal" }).click();

    const links = channelsSection(otherPage).getByRole("link");
    await expect(links.filter({ hasText: name })).toHaveCount(1);
    const names = await links.allTextContents();
    expect(names).toEqual([...names].sort());
    await otherPage.context().close();
  });

  test("o Canal privado aparece para quem foi convidado, com o Histórico", async ({
    loggedInPage: page,
    browser,
    database,
    person,
    otherPerson,
    privateChannel,
  }) => {
    const channel = await privateChannel([person]);
    await insertMessage(database, { channelId: channel.id, authorId: person.id, body: "Antes do Convite" });
    const otherPage = await signedInWithRealtime(browser, otherPerson);
    await openChannel(page, channel);
    const dialog = await openInvite(page, channel);
    await choosePerson(dialog, otherPerson);

    await dialog.getByRole("button", { name: "Convidar" }).click();

    await privateChannelLink(otherPage, channel.name).click();
    const history = historyOf(otherPage, channel);
    await expect(history).toContainText("Antes do Convite");
    await expect(history).toContainText(`@${person.username} convidou @${otherPerson.username}`);
    await otherPage.context().close();
  });

  test("a Conversa direta aparece para a outra Pessoa depois da primeira Mensagem", async ({
    loggedInPage: page,
    browser,
    database,
    person,
    otherPerson,
    extraPerson,
    directConversation,
  }) => {
    for (const other of [otherPerson, extraPerson]) {
      const conversation = await directConversation(otherPerson, other);
      await insertMessage(database, { channelId: conversation.id, authorId: otherPerson.id, body: "Oi" });
    }
    const otherPage = await signedInWithRealtime(browser, otherPerson);
    const dialog = await openNewConversation(page);
    await (await searchConversation(dialog, otherPerson)).click();
    await expectDirectConversation(page, otherPerson);
    const composer = directComposerOf(page, otherPerson);
    await composer.fill("Primeira mensagem");

    await composer.press("Enter");

    const links = directConversationsSection(otherPage).getByRole("link");
    await expect(links).toHaveCount(3);
    await expect(links.nth(0)).toHaveAccessibleName(`${otherPerson.name} (você)`);
    await expect(links.nth(1)).toHaveAccessibleName(person.name);
    await expect(links.nth(2)).toHaveAccessibleName(extraPerson.name);
    const sent = directHistoryOf(page, otherPerson).getByRole("listitem").filter({ hasText: "Primeira mensagem" });
    await expect(sent).not.toHaveAttribute("aria-busy");
    await expect(directConversationLink(page, otherPerson)).toHaveAttribute("aria-current", "page");
    await otherPage.context().close();
  });
});
