// spec: e2e/plans/03-canais-privados.plan.md
// seed: e2e/seed.spec.ts
import { expect, historyOf, insertInviteNotice, openChannel, removePerson, test } from "../fixtures";

test.describe("Aviso no histórico", () => {
  test("a Pessoa apagada aparece como alguém no Aviso", async ({
    loggedInPage: page,
    person,
    extraPerson,
    privateChannel,
    database,
  }) => {
    const channel = await privateChannel([person, extraPerson]);
    await insertInviteNotice(database, { channelId: channel.id, actorId: person.id, inviteeIds: [extraPerson.id] });
    await removePerson(database, extraPerson);

    await openChannel(page, channel);

    const notice = historyOf(page, channel).getByRole("listitem").filter({ hasText: "convidou" });
    await expect(notice).toHaveText(`@${person.username} convidou alguém`);
  });
});
