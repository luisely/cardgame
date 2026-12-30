# Card Game: guia para agentes de IA

Jogo de cartas para 2 jogadores, no navegador. Dois modos: **online** (salas por link, servidor autoritativo) e **local** (dois jogadores na mesma tela). Textos da interface online em português; código e comentários em inglês.

## Regras do jogo

- **Baralho:** 54 cartas únicas, 6 cores × valores de 1 a 9. O id é `valor+cor` (`"7red"`).
- **Início:** 6 cartas para cada jogador; `top` sempre começa, inclusive na revanche.
- **Turno:** jogar 1 carta da mão no seu lado de uma das 7 pedras; o jogo compra 1 carta (se houver) e passa a vez. Não há como desfazer.
- **Reivindicar:** antes de jogar a carta, quem completou um lado pode ficar com a pedra se nenhuma carta fora da mesa faz o oponente incompleto vencer (`canClaimStone`). A própria mão conta como "fora da mesa", para não revelá-la. Não gasta a vez, e a pedra fica fechada para os dois.
- **Passar:** é automático, só para quem não tem onde jogar nem o que reivindicar (`turn.ts`).
- **Pedra:** até 3 cartas por lado. Resolve sozinha quando os dois lados estão completos: vence quem tem mais pontos. **Empate: vence quem completou seu lado primeiro** (`firstToComplete`).
- **Vitória:** 4 pedras quaisquer **ou** 3 pedras vizinhas. A partida termina na hora. Não existe empate: com as 7 pedras resolvidas, alguém tem pelo menos 4.

Pontos de um lado = soma dos valores + bônus, aplicado ao completar 3 cartas:

| Combinação | Bônus |
|---|---|
| Sequência da mesma cor | 500 (300 + 200) |
| Trinca | 400 |
| Sequência | 300 |
| Mesma cor | 200 |
| Nenhuma | 0 |

## Estrutura

Monorepo com pnpm workspaces e Turborepo.

- `packages/shared`: regras puras, sem I/O, usadas pelos dois lados. **Fonte única das regras.**
  - `deck.ts` (baralho, `HAND_SIZE`, `shuffle`), `createStones.ts` (`STONE_COUNT`, `CARDS_PER_STONE_SIDE`)
  - `checkScore.ts` (bônus e nome da combinação), `stoneReducer.ts` (joga a carta e resolve a pedra), `winCondition.ts` (`findWinner`, `findMatchPoints`)
  - `claimStone.ts` (quando uma pedra pode ser reivindicada), `turn.ts` (onde se pode jogar e de quem é a próxima vez)
  - `protocol.ts` (mensagens, `PlayerView`, `parseClientMessage`), `comboExamples.ts` (exemplos do modal de regras)
- `apps/worker`: servidor no Cloudflare Workers, com Durable Objects via `partyserver`.
  - `gameEngine.ts`: estado e validação de uma partida, puro e testável
  - `index.ts`: `GameRoom`, a ponte entre WebSocket, engine e storage. 1 sala = 1 Durable Object
- `apps/web`: React + Vite + Tailwind 4 + Motion.
  - `src/mp/`: cliente online (socket, identidade, links de sala)
  - `src/view/pages/`: `Home`, `Room` (online), `Board` (local)
  - `src/view/components/`: peças visuais compartilhadas
  - `src/view/motion/`: animações do tabuleiro (Motion) e o ponto de onde a carta foi jogada

Import das regras: `@shared/<arquivo>`. O alias está nos `tsconfig.json`, em `apps/web/vite.config.ts` e em `apps/worker/vitest.config.ts`.

Não há biblioteca de rotas. `App.tsx` decide pela URL: `?room=<id>` abre a sala, `?local=1` o modo local, e o resto a Home.

## Como o modo online funciona

1. O cliente abre um WebSocket em `/parties/game-room/<sala>` e envia `join` com seu `playerId` (UUID no `localStorage`).
2. O primeiro a entrar recebe `top`, o segundo `bottom`; com os dois, as cartas são distribuídas. O mesmo `playerId` recupera o assento. Um terceiro recebe `room-full`.
3. O cliente envia `placeCard`, `claimStone` ou `rematch`. O servidor valida, salva e manda a **cada jogador** a sua própria `PlayerView`.
4. O cliente só desenha a última `PlayerView`; não há atualização otimista.

Fases: `waiting` → `playing` → `finished` → (revanche) `playing`.

### Invariantes do servidor: não quebrar

- **Informação oculta:** `viewFor` nunca expõe a mão do oponente nem a ordem do baralho, só contagens.
- **`playerId` é a credencial do assento.** Não o coloque na `PlayerView`, na URL do socket nem em logs.
- **O servidor não confia no cliente.** Mensagem nova passa por `parseClientMessage`, e a regra é checada no engine.
- **Toda mudança de estado precisa de `persist()` antes do broadcast.** O objeto hiberna (`hibernate: true`) e perde a memória; `onStart` o reconstrói do snapshot. Campo novo no engine deve entrar em `snapshot()` e `restore()`, tolerando snapshots antigos sem ele.
- **Compare conexões por identidade, não por `id`.** Quem reconecta reutiliza o id.
- **`connected` não é persistido:** é recalculado a partir dos sockets vivos.
- **Expiração:** cada gravação renova um alarme de 24h; ao disparar, a sala sem conexões é apagada.

### Detalhes do cliente

- `top`/`bottom` são assentos. No online, **o seu lado é sempre desenhado embaixo**, seja qual for o assento; no local, as posições são fixas.
- `maxEnqueuedMessages: 0` é proposital: uma jogada na fila sairia antes do `join` e seria recusada. Offline, o tabuleiro fica bloqueado.
- Erros trafegam como `GameErrorCode`; o texto fica em `ERROR_LABELS`, em `Room/index.tsx`.
- `room-full` é permanente na tela; os outros erros somem após 4s.
- Animações usam `m.*` de `motion/react-m`, dentro de `BoardMotion`; `motion.*` lança erro (`strict`). A carta jogada voa da mão até a pedra (`cardOrigin.ts`); a do oponente sai da mão virada no topo, e a comprada sai do baralho (`anchors.ts`).
- Jogar são dois toques: carta (`useCardSelection`) e depois pedra (`StoneColumn`), iguais nos dois modos. Não há arraste, de propósito: funciona mal no celular.
- `side` (`up`/`down`) é onde algo é desenhado; `player` (`top`/`bottom`) é o assento. As peças visuais só conhecem `side`.
- Ao resolver uma pedra, a ordem é: carta pousa, `ComboBadge` mostra a combinação, `StoneMarker` desliza para o vencedor. Os atrasos são coordenados (`settleDelay.ts`); mudou um, reveja os outros. Pedra reivindicada se move na hora.
- `MatchResult` cobre a tela no fim da partida, some sozinho ou no primeiro toque e nunca bloqueia cliques (`pointer-events-none`).
- O botão "Nova partida" aparece 5s após o fim e exige os dois conectados.

## Modo local

`Board/components/BoardContext` guarda o estado no React e **não usa `GameEngine`**, só as funções de `shared`. Mudou o fluxo do turno (comprar, passar a vez)? Altere nos dois lugares. Nada é salvo: recarregar a página perde a partida.

## Comandos

Na raiz:

```bash
pnpm install
pnpm dev                 # web + worker (porta 8787)
pnpm dev:worker:docker   # worker em container, para glibc < 2.32
pnpm typecheck && pnpm test && pnpm build   # rodar antes de concluir uma tarefa
pnpm --filter @cardgame/worker test         # um pacote só
```

- `VITE_PARTY_HOST`: host do worker, sem protocolo. Em produção, precisa existir **no momento do build** do site.
- `pnpm deploy:worker` publica o servidor. Só com pedido explícito.
- Mudou `protocol.ts` de forma incompatível? Publique worker e web juntos.
- Depois de mudar dependências, quem usa Docker roda `docker compose build worker`.

## Onde mexer

| Tarefa | Arquivos |
|---|---|
| Bônus ou combinação | `checkScore.ts`, `comboExamples.ts`, `comboLabels.ts` em `apps/web` |
| Condição de vitória | `winCondition.ts` |
| Tamanho da mão, pedras, cartas por lado | constantes em `deck.ts` e `createStones.ts` |
| Nova cor de carta | `card.ts`, `deck.ts`, `colorVariants` e `COLOR_NAMES` em `CardFace.tsx`, símbolo em `CardSymbol.tsx` |
| Nova mensagem do cliente | `protocol.ts` (tipo e parser), `gameEngine.ts`, `index.ts` do worker, `useServerGame.ts` |
| Novo erro | `GameErrorCode`, `ERROR_LABELS` |

O modal de regras e a Home leem as constantes de `shared`; não escreva esses números à mão.

## Convenções

- TypeScript `strict`, sem ponto e vírgula, aspas simples, 2 espaços.
- Comentários explicam o porquê, não o quê.
- Testes em Vitest, ao lado do arquivo (`*.test.ts[x]`). Mudou uma regra, mude o teste. O engine aceita um `shuffle` injetado para partidas previsíveis.
- `GameRoom` (WebSocket, storage, hibernação) **não tem teste automatizado**: valide com `pnpm dev` e dois perfis de navegador. Duas abas do mesmo perfil são o mesmo jogador.

## Pegadinhas

- A cor `yellow` aparece **violeta** na tela (`CardFace.tsx`).
- `pnpm lint` não verifica nada: o ESLint não está instalado.
- Tailwind 4 ainda usa `tailwind.config.js`, carregado por `@config` em `index.css`.
- `motion` e as páginas `Room` e `Board` são carregados sob demanda; mantenha-os fora do bundle da Home.
