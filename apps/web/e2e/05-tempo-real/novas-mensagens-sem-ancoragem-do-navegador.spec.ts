// spec: e2e/plans/05-tempo-real.plan.md
// seed: e2e/seed.spec.ts
import { expect, messageOf, readAboveWithOtherPerson, sendFromComposer, test } from "../fixtures";

test.describe("Novas mensagens", () => {
  test("sem a ancoragem da rolagem do navegador, a Mensagem lida fica no lugar quando chega outra no fim", async ({
    loggedInPage: page,
    browser,
    database,
    person,
    otherPerson,
    privateChannel,
  }) => {
    const channel = await privateChannel([person, otherPerson]);
    // Como o Safari, que não ancora a rolagem: o estilo entra em cada página que o teste abre.
    await page.addInitScript(() => {
      document.addEventListener("DOMContentLoaded", () => {
        const style = document.createElement("style");
        style.textContent = "* { overflow-anchor: none !important; }";
        document.head.append(style);
      });
    });
    const { otherPage, reading } = await readAboveWithOtherPerson(page, browser, database, channel, otherPerson);
    const before = await reading.boundingBox();

    await sendFromComposer(otherPage, channel, "Chegou enquanto lia");

    await expect(messageOf(page, channel, "Chegou enquanto lia")).toBeAttached();
    expect(await reading.boundingBox()).toEqual(before);
    await otherPage.context().close();
  });
});
