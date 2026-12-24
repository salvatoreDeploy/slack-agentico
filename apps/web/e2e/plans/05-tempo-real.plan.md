# Tempo real (F05): plano de testes e2e

Plano de testes e2e da F05 (`apps/web/AGENTS.md`, "Testes de ponta a ponta"). A spec da F05
(`docs/funcionalidades/05-tempo-real/spec.md`, "Decisões de teste") é dona do que é coberto; este
plano é dono dos passos de cada cenário. Cada tarefa de tela acrescenta os cenários dela.

**Seed:** `e2e/seed.spec.ts`

**Fixtures:** as da F02 à F04 (`e2e/plans/02-canais-publicos.plan.md` a
`e2e/plans/04-conversas-diretas-e-perfis.plan.md`).

## 1. Leituras no cache do SWR

### 1.1 abre-a-conversa-sem-leitura-a-mais

**File:** `e2e/05-tempo-real/abre-a-conversa-sem-leitura-a-mais.spec.ts`

Steps:
1. Gravar uma Mensagem no Canal da fixture.
2. Com Sessão, passar a registrar as chamadas de Server Action (o `POST` com o cabeçalho
   `next-action`).
3. Abrir o Canal pelo endereço e esperar a rede ficar parada.

Expected: o histórico mostra a Mensagem, a barra lateral mostra o Canal, e nenhuma Server Action
foi chamada: o Histórico e as listas da barra lateral vêm dos Server Components, como dados
iniciais do cache.
