// spec: e2e/plans/04-conversas-diretas-e-perfis.plan.md
// seed: e2e/seed.spec.ts
import {
  expect,
  expectProfile,
  historyOf,
  insertMessage,
  messageAuthor,
  openChannel,
  profilePanel,
  routeServerAction,
  test,
} from "../fixtures";

test.describe("Perfil pelo autor da Mensagem", () => {
  test("a falha ao abrir a Conversa direta mantém o painel com o aviso e o endereço", async ({
    loggedInPage: page,
    otherPerson,
    testChannel,
    database,
  }) => {
    await insertMessage(database, { channelId: testChannel.id, authorId: otherPerson.id, body: "Oi" });
    await openChannel(page, testChannel);
    await messageAuthor(historyOf(page, testChannel), otherPerson).click();
    const panel = profilePanel(page);
    await expectProfile(panel, otherPerson);
    // Instalada depois de o perfil carregar: a próxima Server Action é a de abrir.
    await routeServerAction(page, "**/*", (route) => route.abort());
    const url = page.url();

    await panel.getByRole("button", { name: "Enviar mensagem" }).click();

    await expect(panel.getByRole("alert")).toHaveText("Não foi possível abrir a conversa. Tente de novo.");
    await expect(panel).toBeVisible();
    expect(page.url()).toBe(url);
  });
});
