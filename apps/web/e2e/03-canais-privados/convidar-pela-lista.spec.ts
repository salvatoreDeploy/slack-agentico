// spec: e2e/plans/03-canais-privados.plan.md
// seed: e2e/seed.spec.ts
import {
  choosePerson,
  expect,
  historyOf,
  inviteResults,
  inviteSearch,
  openChannel,
  openInvite,
  participantsButton,
  test,
} from "../fixtures";

test.describe("Convidar pela lista de Participantes", () => {
  test("convida duas Pessoas, e o Aviso e a contagem aparecem na hora", async ({
    loggedInPage: page,
    person,
    otherPerson,
    extraPerson,
    privateChannel,
  }) => {
    const channel = await privateChannel([person]);
    await openChannel(page, channel);
    await expect(participantsButton(page)).toHaveAccessibleName("1 participante");
    const dialog = await openInvite(page, channel);
    await expect(dialog).toContainText("Quem você convidar vê todo o histórico do canal.");
    await expect(inviteSearch(dialog)).toBeFocused();
    await inviteSearch(dialog).fill(person.username);
    const self = inviteResults(dialog).filter({ hasText: `@${person.username}` });
    await expect(self).toContainText("Participante");
    await expect(self).toHaveAttribute("aria-disabled", "true");
    await self.click({ force: true });
    await expect(dialog.getByRole("list", { name: "Pessoas escolhidas" })).toHaveCount(0);
    await choosePerson(dialog, otherPerson);
    await choosePerson(dialog, extraPerson);
    await dialog.getByRole("button", { name: `Tirar ${extraPerson.name}` }).click();
    await expect(dialog.getByRole("button", { name: `Tirar ${extraPerson.name}` })).toHaveCount(0);
    await choosePerson(dialog, extraPerson);

    await dialog.getByRole("button", { name: "Convidar" }).click();

    await expect(dialog).toBeHidden();
    await expect(participantsButton(page)).toBeFocused();
    await expect(participantsButton(page)).toHaveAccessibleName("3 participantes");
    await expect(historyOf(page, channel)).toContainText(
      `@${person.username} convidou @${otherPerson.username} e @${extraPerson.username}`,
    );
  });
});
