import { describe, expect, it } from "vitest";
import { inviteNoticeText } from "./invite-notice";

const ana = { id: "1", name: "Ana Souza", username: "ana" };
const bruno = { id: "2", name: "Bruno Lima", username: "bruno" };
const carla = { id: "3", name: "Carla Dias", username: "carla" };
const davi = { id: "4", name: "Davi Reis", username: "davi" };

// O texto do Aviso no histórico (spec da F03, "BFF e telas"), com "alguém" no lugar de uma Pessoa
// que não existe mais.
describe("inviteNoticeText", () => {
  it.each([
    ["um convidado", ana, [bruno], "@ana convidou @bruno"],
    ["dois convidados", ana, [bruno, carla], "@ana convidou @bruno e @carla"],
    ["três convidados", ana, [bruno, carla, davi], "@ana convidou @bruno, @carla e @davi"],
    ["quem convidou apagado", null, [bruno], "alguém convidou @bruno"],
    ["um convidado apagado", ana, [bruno, null], "@ana convidou @bruno e alguém"],
  ])("%s", (_case, actor, invitees, text) => {
    expect(inviteNoticeText(actor, invitees)).toBe(text);
  });
});
