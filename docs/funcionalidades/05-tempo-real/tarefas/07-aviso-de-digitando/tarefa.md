# 07: Aviso de digitando

**Status:** em andamento

**O que construir:** quem está com uma Conversa aberta vê quem está escrevendo nela: "Ana está
digitando…", "Ana e Bruno estão digitando…" ou "Várias Pessoas estão digitando…". O aviso some
quando a Pessoa envia, apaga o texto, sai da Conversa, perde a conexão ou passa 5 segundos sem
digitar. Só os Participantes o recebem, a Pessoa nunca vê o aviso de si mesma, nem em outra aba,
e o aviso não empurra o Histórico nem o campo de Mensagem.

Fonte: PRD da F05, H4 e H10; spec da F05, "Aviso de digitando", "Eventos" (`typing.started` e
`typing.stopped`) e "BFF e telas" (Aviso de digitando); GLOSSARY.md, "Aviso de digitando".

**Decisões consumidas de outras tarefas:**
- O envelope, a interface de emissão de eventos efêmeros e a leitura dos ids dos Participantes:
  tarefa 03.
- O nome dos frames e o microtexto do Aviso de digitando: tarefa 01.

**Bloqueada por:** 01 (Design da F05 no Pencil), 03 (Mensagens na hora)

- [ ] **CA1** · O `typing` de uma conexão chega como `typing.started` às conexões dos outros
  Participantes e a nenhuma conexão de quem escreve; quem não participa da Conversa não consegue
  emitir para ela. Provado por e2e.
- [ ] **CA2** · O `typing_stopped` chega como `typing.stopped`, e a conexão que cai emite
  `typing.stopped` para as Conversas em que escrevia. Provado por e2e.
- [ ] **CA3** · Na web, o campo de Mensagem emite `typing` no máximo uma vez a cada `intervalo do
  Aviso de digitando` enquanto tem texto e muda, e `typing_stopped` ao enviar, ao esvaziar e ao
  sair da Conversa.
- [ ] **CA4** · O aviso de cada Pessoa vence pela `duração do Aviso de digitando` e sai antes com o
  `typing.stopped` ou com uma Mensagem dela na Conversa. O texto vem de uma função pura, provada
  por Vitest para uma, duas, e três ou mais Pessoas.
- [ ] **CA5** · A linha do aviso tem altura fixa e `aria-live="polite"`, sem empurrar o Histórico
  nem o campo.
- [ ] **CA6** · A suíte do Playwright cobre: o aviso aparece com o nome e some ao enviar; duas
  Pessoas aparecem pelo nome; a própria Pessoa não vê o aviso de si mesma em outra aba. O axe roda
  na Conversa com o aviso, sem violações. Registro na pasta desta tarefa: a validação visual do
  aviso, nos dois temas.
- [ ] **CA7** · O LLD é atualizado pela skill `lld`: os valores do Aviso de digitando e o gateway
  passam a existir.
