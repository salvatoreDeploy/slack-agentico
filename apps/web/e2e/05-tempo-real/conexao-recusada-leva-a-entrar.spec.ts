// spec: e2e/plans/05-tempo-real.plan.md
// seed: e2e/seed.spec.ts
import { blockRealtime, deleteSessions, expect, openChannel, RECONNECT_TIMEOUT_MS, test } from "../fixtures";

test.describe("Fim da Sessão no tempo real", () => {
  test("a conexão recusada leva a Entrar com a página atual no voltar", async ({
    loggedInPage: page,
    person,
    testChannel: channel,
    database,
  }) => {
    const unblock = await blockRealtime(page);
    await openChannel(page, channel);
    await deleteSessions(database, person);

    await unblock();

    // A próxima tentativa automática do Socket.IO é recusada com `unauthenticated`.
    await expect(page).toHaveURL(`/entrar?voltar=${encodeURIComponent(`/canais/${channel.id}`)}`, { timeout: RECONNECT_TIMEOUT_MS });
  });
});
