// spec: e2e/plans/05-tempo-real.plan.md
// seed: e2e/seed.spec.ts
import {
  blockRealtime,
  composerOf,
  expect,
  historyOf,
  insertMessage,
  openChannel,
  participantsButton,
  test,
} from "../fixtures";

/** A reconexão automática do Socket.IO espera até alguns segundos entre as tentativas. */
const RECONNECT_TIMEOUT_MS = 15_000;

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
    await database.query("INSERT INTO participations (conversation_id, person_id) VALUES ($1, $2)", [
      channel.id,
      otherPerson.id,
    ]);

    await unblock();

    await expect(
      historyOf(page, channel).getByRole("listitem").filter({ hasText: "Gravada antes da conexão" }),
    ).toBeVisible({ timeout: RECONNECT_TIMEOUT_MS });
    await expect(participantsButton(page)).toHaveAccessibleName("2 participantes");
    await expect(composerOf(page, channel)).toHaveValue("Rascunho que fica");
  });
});
