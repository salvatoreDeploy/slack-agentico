// spec: e2e/plans/03-canais-privados.plan.md
// seed: e2e/seed.spec.ts
import type { Page } from "@playwright/test";
import { CHANNEL_ID_PATTERN, choosePerson, expect, openCreateChannel, participantsButton, test } from "../fixtures";

/** Cria o Canal privado pela tela e devolve o diálogo de Convite que abre em seguida. */
async function createPrivateChannel(page: Page, name: string) {
  const dialog = await openCreateChannel(page);
  await dialog.getByLabel("Nome").fill(name);
  await dialog.getByRole("switch", { name: "Tornar privado" }).click();
  await dialog.getByRole("button", { name: "Criar canal" }).click();
  return page.getByRole("dialog", { name: `Convidar pessoas para #${name}` });
}

test.describe("Convidar logo depois de criar", () => {
  test("cria e convida, e o Aviso fica no começo do histórico", async ({
    loggedInPage: page,
    person,
    otherPerson,
    createdChannelName: name,
  }) => {
    const invite = await createPrivateChannel(page, name);
    await expect(invite).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`/canais/${CHANNEL_ID_PATTERN}\\?convidar=1$`));
    await expect(invite).toContainText("Só quem está no canal vê as mensagens dele.");
    await expect(invite).not.toContainText("Quem você convidar vê todo o histórico do canal.");
    await expect(invite.getByRole("button", { name: "Pular" })).toBeVisible();
    await expect(invite.getByRole("button", { name: "Cancelar" })).toHaveCount(0);
    await choosePerson(invite, otherPerson);

    await invite.getByRole("button", { name: "Convidar" }).click();

    await expect(invite).toBeHidden();
    await expect(page).toHaveURL(new RegExp(`/canais/${CHANNEL_ID_PATTERN}$`));
    await expect(participantsButton(page)).toHaveAccessibleName("2 participantes");
    const history = page.getByRole("list", { name: `Mensagens de #${name}` }).getByRole("listitem");
    await expect(history.last()).toHaveText(`@${person.username} convidou @${otherPerson.username}`);
    await expect(history.filter({ hasText: "convidou" })).toHaveCount(1);
  });
});
