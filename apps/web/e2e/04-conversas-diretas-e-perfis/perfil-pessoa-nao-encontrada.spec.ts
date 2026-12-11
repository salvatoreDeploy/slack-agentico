// spec: e2e/plans/04-conversas-diretas-e-perfis.plan.md
// seed: e2e/seed.spec.ts
import {
  expect,
  historyOf,
  insertMessage,
  messageAuthor,
  openChannel,
  profilePanel,
  removePerson,
  test,
} from "../fixtures";

test.describe("Perfil pelo autor da Mensagem", () => {
  test("o perfil de quem foi apagado depois de a página abrir mostra que não está mais disponível", async ({
    loggedInPage: page,
    extraPerson,
    testChannel,
    database,
  }) => {
    await insertMessage(database, { channelId: testChannel.id, authorId: extraPerson.id, body: "Até logo" });
    await openChannel(page, testChannel);
    const author = messageAuthor(historyOf(page, testChannel), extraPerson);
    await expect(author).toBeVisible();
    await removePerson(database, extraPerson);

    await author.click();

    const panel = profilePanel(page);
    await expect(panel.getByText("Este perfil não está mais disponível.")).toBeVisible();
    await expect(panel.getByRole("button", { name: "Enviar mensagem" })).toHaveCount(0);
    await expect(panel.getByText("Cargo")).toHaveCount(0);
  });
});
