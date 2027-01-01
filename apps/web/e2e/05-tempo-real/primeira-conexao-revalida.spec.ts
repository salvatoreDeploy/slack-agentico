// spec: e2e/plans/05-tempo-real.plan.md
// seed: e2e/seed.spec.ts
import {
  blockRealtime,
  composerOf,
  expect,
  historyOf,
  insertMessage,
  insertParticipation,
  openChannel,
  participantsButton,
  RECONNECT_TIMEOUT_MS,
  test,
} from "../fixtures";

test.describe("Primeira conexão", () => {
  test("a Mensagem gravada antes de a conexão abrir aparece com a contagem nova, e o texto do campo de Mensagem fica", async ({
    loggedInPage: page,
    database,
    person,
    otherPerson,
    privateChannel,
  }) => {
    const unblock = await blockRealtime(page);
    const channel = await privateChannel([person]);
    await openChannel(page, channel);
    await expect(participantsButton(page)).toHaveAccessibleName("1 participante");
    await composerOf(page, channel).fill("Rascunho que fica");
    await insertMessage(database, { channelId: channel.id, authorId: person.id, body: "Gravada antes da conexão" });
    await insertParticipation(database, channel.id, otherPerson.id);

    await unblock();

    await expect(
      historyOf(page, channel).getByRole("listitem").filter({ hasText: "Gravada antes da conexão" }),
    ).toBeVisible({ timeout: RECONNECT_TIMEOUT_MS });
    await expect(participantsButton(page)).toHaveAccessibleName("2 participantes");
    await expect(composerOf(page, channel)).toHaveValue("Rascunho que fica");
  });
});
