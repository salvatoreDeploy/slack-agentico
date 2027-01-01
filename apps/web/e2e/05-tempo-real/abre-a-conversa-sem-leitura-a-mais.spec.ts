// spec: e2e/plans/05-tempo-real.plan.md
// seed: e2e/seed.spec.ts
import type { Request } from "@playwright/test";
import { blockRealtime, expect, historyOf, insertMessage, isServerActionRequest, openChannel, test } from "../fixtures";

test.describe("Leituras no cache do SWR", () => {
  test("abre a conversa sem leitura a mais", async ({ loggedInPage: page, person, testChannel: channel, database }) => {
    // Sem o tempo real: a primeira conexão revalida as listas, e o teste prova só a abertura.
    await blockRealtime(page);
    await insertMessage(database, { channelId: channel.id, authorId: person.id, body: "mensagem já gravada" });
    const actions: Request[] = [];
    page.on("request", (request) => {
      if (isServerActionRequest(request)) {
        actions.push(request);
      }
    });

    await openChannel(page, channel);
    await page.waitForLoadState("networkidle");

    await expect(historyOf(page, channel).getByRole("listitem").filter({ hasText: "mensagem já gravada" })).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: "Canais e conversas" }).getByRole("link", { name: channel.name }),
    ).toBeVisible();
    expect(actions.map((request) => request.url())).toEqual([]);
  });
});
