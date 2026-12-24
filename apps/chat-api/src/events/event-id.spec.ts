import { compareEventIds } from 'chat-events';
import { describe, expect, it } from 'vitest';
import { EventIdGenerator } from './event-id.js';

// O identificador dos eventos do tempo real (spec da F05, "Publicação e eventos de reconexão").
describe('compareEventIds', () => {
  it.each([
    ['o de milissegundo menor vem antes', '1700000000000-5', '1700000000001-0'],
    ['no mesmo milissegundo, o de contador menor vem antes', '1700000000000-0', '1700000000000-1'],
    ['o contador compara como número, e não como texto', '5-9', '5-10'],
  ])('compara os identificadores pela ordem de geração: %s', (_case, earlier, later) => {
    expect(compareEventIds(earlier, later)).toBeLessThan(0);
    expect(compareEventIds(later, earlier)).toBeGreaterThan(0);
  });

  it('dois identificadores iguais empatam', () => {
    expect(compareEventIds('1700000000000-3', '1700000000000-3')).toBe(0);
  });
});

describe('EventIdGenerator', () => {
  it('sobe o contador no mesmo milissegundo e volta a zero no seguinte', () => {
    const times = [1000, 1000, 1000, 1001];
    const generator = new EventIdGenerator(() => times.shift() ?? 0);

    const ids = [generator.next(), generator.next(), generator.next(), generator.next()];

    expect(ids).toEqual(['1000-0', '1000-1', '1000-2', '1001-0']);
  });

  it('não volta quando o relógio volta: continua no último milissegundo, com o contador seguinte', () => {
    const times = [2000, 1500, 2000];
    const generator = new EventIdGenerator(() => times.shift() ?? 0);

    const ids = [generator.next(), generator.next(), generator.next()];

    expect(ids).toEqual(['2000-0', '2000-1', '2000-2']);
  });
});
