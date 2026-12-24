// spec: e2e/plans/05-tempo-real.plan.md
// seed: e2e/seed.spec.ts
import type { Request } from "@playwright/test";
import {
  expect,
  expectGeral,
  historyOf,
  isServerActionRequest,
  openChannel,
  realtimeOf,
  sendFromComposer,
  signIn,
  test,
} from "../fixtures";

test.describe("Mensagens na hora", () => {
  test("a Mensagem de outra Pessoa aparece no Canal aberto sem recarregar", async ({
    loggedInPage: page,
    browser,
    otherPerson,
    person,
    privateChannel,
  }) => {
    const channel = await privateChannel([person, otherPerson]);
    const context = await browser.newContext();
    const otherPage = await context.newPage();
    await signIn(otherPage, otherPerson);
    await expectGeral(otherPage);
    const otherRealtime = realtimeOf(otherPage);
    await openChannel(otherPage, channel);
    await otherRealtime;
    await openChannel(page, channel);
    const actions: Request[] = [];
    otherPage.on("request", (request) => {
      if (isServerActionRequest(request)) {
        actions.push(request);
      }
    });

    await sendFromComposer(page, channel, "Chegou sem recarregar");

    await expect(historyOf(otherPage, channel).getByRole("listitem").filter({ hasText: "Chegou sem recarregar" })).toBeVisible();
    expect(actions.map((request) => request.url())).toEqual([]);
    await context.close();
  });
});
