// spec: e2e/plans/05-tempo-real.plan.md
// seed: e2e/seed.spec.ts
import {
  expect,
  frameWith,
  historyOf,
  openChannel,
  realtimeOf,
  routeChannelActions,
  sendFromComposer,
  test,
} from "../fixtures";

test.describe("Mensagens na hora", () => {
  test("a própria Mensagem aparece uma vez só na outra aba e na que enviou, mesmo com o evento antes da resposta", async ({
    loggedInPage: page,
    person,
    privateChannel,
  }) => {
    const channel = await privateChannel([person]);
    const otherTab = await page.context().newPage();
    const otherRealtime = realtimeOf(otherTab);
    await openChannel(otherTab, channel);
    await otherRealtime;
    const realtime = realtimeOf(page);
    await openChannel(page, channel);
    const socket = await realtime;
    // A resposta do envio só segue depois que o evento da mesma Mensagem chegou a esta aba.
    let markReplied!: () => void;
    const replied = new Promise<void>((resolve) => (markReplied = resolve));
    await routeChannelActions(page, channel, async (route) => {
      const eventArrived = frameWith(socket, "Uma vez em cada aba");
      const response = await route.fetch();
      await eventArrived;
      await route.fulfill({ response });
      markReplied();
    });

    const sent = await sendFromComposer(page, channel, "Uma vez em cada aba");

    await replied;
    const inOtherTab = historyOf(otherTab, channel).getByRole("listitem").filter({ hasText: "Uma vez em cada aba" });
    await expect(inOtherTab).toHaveCount(1);
    await expect(inOtherTab).not.toHaveAttribute("aria-busy");
    await expect(sent).not.toHaveAttribute("aria-busy");
    await expect(sent).toHaveCount(1);
  });
});
