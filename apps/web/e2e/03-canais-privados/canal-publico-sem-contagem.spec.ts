// spec: e2e/plans/03-canais-privados.plan.md
// seed: e2e/seed.spec.ts
import { expect, openChannel, participantsButton, test } from "../fixtures";

test.describe("Participantes do Canal privado", () => {
  test("o Canal público não mostra a contagem de Participantes", async ({ loggedInPage: page, testChannel }) => {
    await openChannel(page, testChannel);

    await expect(participantsButton(page)).toHaveCount(0);
  });
});
