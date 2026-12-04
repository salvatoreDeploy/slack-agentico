// spec: e2e/plans/03-canais-privados.plan.md
// seed: e2e/seed.spec.ts
import AxeBuilder from "@axe-core/playwright";
import { expect, historyOf, insertInviteNotice, insertMessage, ONE_DAY_MS, openChannel, test } from "../fixtures";

test.describe("Aviso no histórico", () => {
  test("o Aviso aparece na ordem, numa linha própria, depois do separador de dia e sem violações do axe-core", async ({
    loggedInPage: page,
    person,
    otherPerson,
    extraPerson,
    privateChannel,
    database,
  }) => {
    const channel = await privateChannel([person, otherPerson, extraPerson]);
    await insertMessage(database, {
      channelId: channel.id,
      authorId: person.id,
      body: "mensagem de ontem",
      createdAt: new Date(Date.now() - ONE_DAY_MS),
    });
    await insertInviteNotice(database, {
      channelId: channel.id,
      actorId: person.id,
      inviteeIds: [otherPerson.id, extraPerson.id],
      createdAt: new Date(Date.now() - 2 * 60 * 1000),
    });
    await insertMessage(database, {
      channelId: channel.id,
      authorId: otherPerson.id,
      body: "mensagem depois do Convite",
      createdAt: new Date(Date.now() - 60 * 1000),
    });

    await openChannel(page, channel);

    const list = historyOf(page, channel);
    const text = `@${person.username} convidou @${otherPerson.username} e @${extraPerson.username}`;
    await expect(list.getByRole("listitem")).toContainText([
      "mensagem de ontem",
      "Hoje",
      text,
      "mensagem depois do Convite",
    ]);
    const notice = list.getByRole("listitem").filter({ hasText: text });
    await expect(notice).toHaveText(text);
    await expect(notice.getByText(person.name)).toHaveCount(0);
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });
});
