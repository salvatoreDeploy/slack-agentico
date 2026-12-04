// spec: e2e/plans/03-canais-privados.plan.md
// seed: e2e/seed.spec.ts
import {
  choosePerson,
  expect,
  historyOf,
  insertMessage,
  openChannel,
  openInvite,
  privateChannelLink,
  signIn,
  test,
} from "../fixtures";

test.describe("Convidar pela lista de Participantes", () => {
  test("a Pessoa convidada vê o Canal na barra lateral e o histórico anterior", async ({
    loggedInPage: page,
    browser,
    database,
    person,
    otherPerson,
    privateChannel,
  }) => {
    const channel = await privateChannel([person]);
    await insertMessage(database, { channelId: channel.id, authorId: person.id, body: "Mensagem antes do Convite" });
    await openChannel(page, channel);
    const dialog = await openInvite(page, channel);
    await choosePerson(dialog, otherPerson);
    await dialog.getByRole("button", { name: "Convidar" }).click();
    await expect(dialog).toBeHidden();
    const context = await browser.newContext();
    const otherPage = await context.newPage();
    await signIn(otherPage, otherPerson);

    await privateChannelLink(otherPage, channel.name).click();

    const history = historyOf(otherPage, channel);
    await expect(history).toContainText("Mensagem antes do Convite");
    await expect(history).toContainText(`@${person.username} convidou @${otherPerson.username}`);
    await context.close();
  });
});
