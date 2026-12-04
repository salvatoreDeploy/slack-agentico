# Plano da F03-T06: Convidar logo depois de criar

Tarefa: [tarefa.md](tarefa.md) · Spec: [spec.md](../../spec.md) · PRD: [prd.md](../../prd.md)

## Critérios

### CA1

**Marca:** teste no Playwright

**Cenário:**
- Dado o diálogo "Criar canal" com um nome e "Tornar privado" ligado, quando a Pessoa clica em
  "Criar canal", então o endereço passa a `/canais/<id>?convidar=1`, e o diálogo "Convidar pessoas
  para #<nome>" abre:
  - com a descrição "Só quem está no canal vê as mensagens dele.";
  - sem o aviso de histórico;
  - com "Pular" no lugar de "Cancelar".
- Quando o diálogo fecha, o endereço volta a `/canais/<id>`.
- Dado o mesmo fluxo com "Tornar privado" desligado, o Canal público abre sem o diálogo, em
  `/canais/<id>`.

**Teste previsto:** Playwright, em `e2e/03-canais-privados/`:
- `criar-e-convidar.spec.ts`: a abertura, a descrição, "Pular" e o endereço;
- `criar-e-pular.spec.ts`: o endereço sem o parâmetro depois de "Pular".

O Canal público já é provado por `e2e/02-canais-publicos/criar-canal-com-sucesso.spec.ts`, que
confere o endereço terminado no id, sem o parâmetro, e o título do Canal na página, que falharia
com um diálogo aberto por cima. O teste não muda.

### CA2

**Marca:** teste no Playwright

**Cenário:**
- **Criar e convidar:** dado o diálogo de Convite aberto depois de criar, quando a Pessoa escolhe a
  `otherPerson` e convida, então o diálogo fecha, o botão da contagem passa a "2 participantes", e
  o histórico mostra o Aviso "@<person> convidou @<otherPerson>" logo depois do começo do Canal.
- **Criar e pular:** quando a Pessoa clica em "Pular", então o diálogo fecha, a contagem fica em
  "1 participante", o histórico não tem Aviso, e o cadeado está na barra lateral e no cabeçalho.
- **Teclado:** do "Adicionar canal" ao Switch, ao "Criar canal" e, no diálogo de Convite aberto em
  seguida, ao "Pular", só com Tab, Espaço e Enter. O diálogo fecha, e o foco vai ao composer do
  Canal (ver "Decisões", "Foco ao fechar").

**Teste previsto:** Playwright, em `e2e/03-canais-privados/`:
- `criar-e-convidar.spec.ts`;
- `criar-e-pular.spec.ts`;
- `criar-canal-privado-pelo-teclado.spec.ts`, que já existe e passa a ir até o "Pular".

### CA3

**Marca:** documento

**Cenário:** Quem revisa abre o `validacao-visual.md` na pasta desta tarefa e encontra a comparação
do modo de criação com os frames `Diálogos / Convidar pessoas / Escolhidas`, `Ninguém
encontrado`, `Enviando` e `Falha ao convidar`, que são do modo de criação, nos temas claro e
escuro, em 1440 × 900, e como cada estado foi produzido.

## Contrato

O contrato da API não muda.

### Ação Criar canal (web) · alterada

| Item | Antes | Depois |
| --- | --- | --- |
| Sucesso | Revalida a casca e leva a `/canais/<id>` | Igual no Canal público; no Canal privado, leva a `/canais/<id>?convidar=1` |

### Página `/canais/<id>` (web) · alterada

| Item | Descrição |
| --- | --- |
| Parâmetro de consulta | `convidar`, opcional; com o valor `1` num Canal privado, a página abre "Convidar pessoas" no modo de criação. Outro valor, ou um Canal público, ignora o parâmetro |
| Ao fechar o diálogo | A página troca o endereço por `/canais/<id>`, sem nova entrada no histórico do navegador |

## Verificação do contrato

| Item | Critério |
| --- | --- |
| Ação Criar canal: `?convidar=1` no Canal privado | CA1 |
| Ação Criar canal: sem o parâmetro no Canal público | CA1 |
| Página: o modo de criação com `convidar=1` | CA1, CA2 |
| Página: o parâmetro sai ao fechar | CA1 |
| Página: `convidar=1` num Canal público é ignorado | Sem teste próprio: a página só monta o diálogo no Canal privado, o mesmo teste do tipo que decide a contagem, provado na F03-T03 |

## Decisões

- **Componente.** `CreatedChannelInvite`, Client Component pequeno, com o `Dialog` aberto na
  montagem e o `InvitePeopleDialog` da F03-T05 dentro, com:
  - a descrição "Só quem está no canal vê as mensagens dele.", do frame;
  - "Pular" no botão da esquerda.
  
  O `InvitePeopleDialog` não muda: a F03-T05 já o deixou com a descrição e o texto do botão como
  props.
- **Abertura.** A página lê o `searchParams` e monta o `CreatedChannelInvite` só quando
  `convidar=1` e a Conversa é um Canal privado. O estado aberto fica no componente: depois do
  Convite, a revalidação relê a página com o mesmo endereço, e o diálogo já fechado não reabre.
- **Fechar.** "Pular", o X, o Esc e o sucesso do Convite fecham o diálogo, e o componente chama
  `router.replace` com o caminho do Canal, sem rolar a página. O `replace` não deixa a entrada
  `?convidar=1` no histórico do navegador, e voltar não reabre o diálogo.
- **Aviso no começo.** O Convite é o da F03-T05, que revalida o caminho do Canal: o histórico
  relido traz o Aviso logo depois do começo do Canal, porque ainda não há Mensagens. "Pular" não
  grava nada, e o Canal fica só com quem o criou (PRD, H3).
- **Endereço guardado.** Um endereço com `?convidar=1` aberto depois, como um favorito, abre o
  diálogo de novo, num Canal privado de que a Pessoa participa. É inofensivo: o Convite segue as
  mesmas regras, e "Pular" não grava nada.
- **Testes que mudam.** O `criar-canal-privado.spec.ts` da F03-T02 conferia a página do Canal logo
  depois de criar. Com o diálogo aberto por cima, ele passa a fechar o diálogo com "Pular" antes
  das conferências da página. O cenário de "Pular" sem Aviso fica no `criar-e-pular.spec.ts`.
- **Foco ao fechar.** O PRD (H5) diz que o foco volta ao botão que abriu o diálogo, mas aqui o
  diálogo abre sozinho, depois da navegação, e não há botão que o abriu na página. O foco vai ao
  composer do Canal, a próxima ação de quem acabou de criar: o `onCloseAutoFocus` do Radix é
  trocado pelo foco no campo de Mensagem, pelo `id` estável dele. A alternativa, voltar a
  "Adicionar canal", seguiria a letra do PRD, mas levaria o teclado para longe do Canal novo. O PRD
  (H5) ganha a ressalva no commit de plano.

## Arquivos e interfaces

**Web**

- `src/app/actions/create-channel.ts`: o sucesso do Canal privado leva a
  `channelPath(id) + "?convidar=1"`.
- `src/app/utils/conversation-path.ts`: `createdChannelPath(id)`, com o parâmetro, e a constante
  `INVITE_ON_CREATE_PARAM`.
- `src/app/components/created-channel-invite.tsx`: o diálogo do modo de criação.
- `src/app/components/message-composer.tsx`: um `id` estável no campo, para o foco ao fechar.
- `src/app/(app)/(shell)/canais/[id]/page.tsx`: lê o `searchParams` e monta o
  `CreatedChannelInvite`.
- `e2e/03-canais-privados/criar-e-convidar.spec.ts` e `criar-e-pular.spec.ts`.
- `e2e/03-canais-privados/criar-canal-privado.spec.ts` e `criar-canal-privado-pelo-teclado.spec.ts`.
- `e2e/plans/03-canais-privados.plan.md`: os cenários desta tarefa e os que mudam.

## Testes existentes que mudam

- `e2e/03-canais-privados/criar-canal-privado.spec.ts`: fecha o diálogo de Convite com "Pular"
  antes de conferir a página do Canal.
- `e2e/03-canais-privados/criar-canal-privado-pelo-teclado.spec.ts`: segue até o "Pular" e confere
  o foco ao fechar.

## Mudança de dados

Nenhuma.

## Documentos atualizados

Pela skill `lld`, no modo atualizar:

- `docs/lld.md`, "Cliente", tabela de telas: a linha do diálogo "Convidar pessoas" descreve o modo
  de criação, pelo `?convidar=1`, ainda `planejado`.

No PRD da F03, H5: depois de "o foco volta ao botão que os abriu.", a ressalva "No diálogo que abre
logo depois de criar o Canal, o foco vai ao campo de Mensagem."
