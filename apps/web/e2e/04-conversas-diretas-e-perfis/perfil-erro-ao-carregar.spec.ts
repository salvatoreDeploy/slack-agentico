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
  test("mostra o Carregando, o erro ao carregar e, na nova tentativa, o perfil", async ({
    loggedInPage: page,
    otherPerson,
    testChannel,
    database,
  }) => {
    await insertMessage(database, { channelId: testChannel.id, authorId: otherPerson.id, body: "Oi" });
    await openChannel(page, testChannel);
    // A leitura do perfil fica presa até o teste ver o Carregando, e aí falha.
    let failHeld = () => {};
    const held = new Promise<void>((resolve) => (failHeld = resolve));
    let isFailing = true;
    await routeServerAction(page, "**/*", async (route) => {
      if (isFailing) {
        await held;
        await route.abort();
      } else {
        await route.continue();
      }
    });
    const panel = profilePanel(page);

    await messageAuthor(historyOf(page, testChannel), otherPerson).click();

    await expect(panel.getByRole("status", { name: "Carregando o perfil" })).toHaveAttribute("aria-busy", "true");
    failHeld();
    await expect(panel.getByRole("alert")).toContainText("Não foi possível carregar o perfil");
    await expect(panel.getByRole("alert")).toContainText("Verifique sua conexão e tente de novo.");
    isFailing = false;
    await panel.getByRole("button", { name: "Tentar de novo" }).click();
    await expectProfile(panel, otherPerson);
  });
});
