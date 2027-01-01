// spec: e2e/plans/05-tempo-real.plan.md
// seed: e2e/seed.spec.ts
import { expect, messageOf, newMessagesPillOf, readAboveWithOtherPerson, sendFromComposer, test } from "../fixtures";

test.describe("Novas mensagens", () => {
  test("lendo acima, a Mensagem de outra Pessoa não mexe na tela e mostra a pílula, que leva ao fim", async ({
    loggedInPage: page,
    browser,
    database,
    person,
    otherPerson,
    privateChannel,
  }) => {
    const channel = await privateChannel([person, otherPerson]);
    const { otherPage, reading } = await readAboveWithOtherPerson(page, browser, database, channel, otherPerson);
    const before = await reading.boundingBox();

    await sendFromComposer(otherPage, channel, "Chegou enquanto lia");

    const arrived = messageOf(page, channel, "Chegou enquanto lia");
    await expect(arrived).toBeAttached();
    await expect(newMessagesPillOf(page)).toHaveText("Novas mensagens");
    expect(await reading.boundingBox()).toEqual(before);
    await newMessagesPillOf(page).click();
    await expect(arrived).toBeInViewport();
    await expect(newMessagesPillOf(page)).toHaveCount(0);
    await otherPage.context().close();
  });
});
