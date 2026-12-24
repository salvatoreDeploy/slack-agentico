/**
 * Gera o identificador `<ms>-<seq>` dos eventos duráveis (spec da F05, "Publicação e eventos de
 * reconexão"): o tempo em milissegundos e um contador dentro do mesmo milissegundo. Ele nunca é
 * menor que o último: um relógio igual ou anterior ao último continua no último milissegundo, com o
 * contador seguinte. A API roda com uma instância só (HLD 6.2), então o contador do processo basta.
 */
export class EventIdGenerator {
  private lastMs = -1;
  private seq = 0;

  constructor(private readonly now: () => number = Date.now) {}

  next(): string {
    const ms = this.now();
    if (ms > this.lastMs) {
      this.lastMs = ms;
      this.seq = 0;
    } else {
      this.seq += 1;
    }
    return `${this.lastMs}-${this.seq}`;
  }
}
