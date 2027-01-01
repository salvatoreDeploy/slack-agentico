// spec: e2e/plans/05-tempo-real.plan.md
// seed: e2e/seed.spec.ts
import {
  choosePerson,
  expect,
  historyOf,
  openChannel,
  openInvite,
  participantsButton,
  signInWithRealtime,
  test,
} from "../fixtures";

test.describe("Convite na hora", () => {
  test("o Convite mostra a contagem e o Aviso na hora aos Participantes, sem repetir o Aviso", async ({
    loggedInPage: page,
    browser,
    person,
    otherPerson,
    extraPerson,
    privateChannel,
  }) => {
    const channel = await privateChannel([person, otherPerson]);
    const otherPage = await signInWithRealtime(browser, otherPerson);
    await openChannel(otherPage, channel);
    await expect(participantsButton(otherPage)).toHaveAccessibleName("2 participantes");
    await openChannel(page, channel);
    const dialog = await openInvite(page, channel);
    await choosePerson(dialog, extraPerson);

    await dialog.getByRole("button", { name: "Convidar" }).click();

    const notice = `@${person.username} convidou @${extraPerson.username}`;
    await expect(participantsButton(otherPage)).toHaveAccessibleName("3 participantes");
    await expect(historyOf(otherPage, channel).getByRole("listitem").filter({ hasText: notice })).toHaveCount(1);
    await expect(dialog).toBeHidden();
    await expect(participantsButton(page)).toHaveAccessibleName("3 participantes");
    await expect(historyOf(page, channel).getByRole("listitem").filter({ hasText: notice })).toHaveCount(1);
    await otherPage.context().close();
  });
});
