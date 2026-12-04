// spec: e2e/plans/03-canais-privados.plan.md
// seed: e2e/seed.spec.ts
import AxeBuilder from "@axe-core/playwright";
import { choosePerson, expect, inviteResults, inviteSearch, openChannel, openInvite, test } from "../fixtures";

test.describe("Convidar pela lista de Participantes", () => {
  test("o diálogo com resultados e com fichas não tem violações do axe-core", async ({
    loggedInPage: page,
    person,
    otherPerson,
    privateChannel,
  }) => {
    const channel = await privateChannel([person]);
    await openChannel(page, channel);
    const dialog = await openInvite(page, channel);
    await choosePerson(dialog, otherPerson);
    await inviteSearch(dialog).fill(person.username);
    await expect(inviteResults(dialog)).toHaveCount(1);

    const results = await new AxeBuilder({ page }).analyze();

    expect(results.violations).toEqual([]);
  });
});
