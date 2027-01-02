# Card Game: guia para agentes de IA

Jogo de cartas para 2 jogadores, no navegador. Dois modos: **online** (salas por link, servidor autoritativo) e **local** (dois jogadores na mesma tela). Cada partida é **clássica** ou **com cartas especiais** (`GameMode`), **normal** (7 pedras) ou **longa** (9). Textos da interface online em português; código e comentários em inglês.

## Regras do jogo (clássico)

- **Baralho:** 54 cartas únicas, 6 cores × valores de 1 a 9. O id é `valor+cor` (`"7red"`).
- **Início:** 6 cartas para cada jogador; `top` sempre começa, inclusive na revanche.
- **Turno:** jogar 1 carta da mão no seu lado de uma das pedras; o jogo compra 1 carta (se houver) e passa a vez. Não há como desfazer (no modo especial, há).
- **Reivindicar:** antes de jogar a carta, quem completou um lado pode ficar com a pedra se nenhuma carta fora da mesa faz o oponente incompleto vencer (`canClaimStone`). A própria mão conta como "fora da mesa", para não revelá-la. Não gasta a vez, e a pedra fica fechada para os dois.
- **Passar:** é automático, só para quem não tem onde jogar nem o que reivindicar (`turn.ts`).
- **Pedra:** até 3 cartas por lado. Resolve sozinha quando os dois lados estão completos: vence quem tem mais pontos. **Empate: vence quem completou seu lado primeiro** (`firstToComplete`).
- **Vitória:** a maioria das pedras (4 de 7, 5 de 9; `stonesToWin`) **ou** 3 vizinhas. A partida termina na hora. Não existe empate, porque a quantidade de pedras é sempre ímpar.
- **Tempo por vez** (só online): 60s no clássico e 90s com especiais (`TURN_SECONDS`), para a vez inteira; voltar a jogada não devolve tempo. Quem abre a sala pode desligar (`?time=off`). Se acabar, o jogo termina a vez (`timeOut`): a carta normal mais fraca, onde o jogador tem menos cartas, e a compra. Pular a vez seria vantagem. Três seguidas (`MAX_MISSED_TURNS`) perdem a partida. O relógio só para com os dois desconectados.
- **Partida longa:** só muda a quantidade de pedras. Quem abre a sala escolhe (`?stones=9`); o convite não a leva, e a revanche a mantém.

Pontos de um lado = soma dos valores + bônus, aplicado ao completar 3 cartas:

| Combinação | Bônus |
|---|---|
| Sequência da mesma cor | 500 (300 + 200) |
| Trinca | 400 |
| Sequência | 300 |
| Mesma cor | 200 |
| Nenhuma | 0 |

## Modo com cartas especiais

Só o que muda em relação ao clássico. Quem abre a sala escolhe o modo (`?mode=special`); o convite não o leva, e a revanche o mantém.

- **Mão de 7** e um segundo baralho de 11 cartas (`SPECIAL_DECK`).
- **Turno em etapas** (`TurnStep`): `play` → `draw` (escolher o baralho; pulada só se os dois estiverem vazios) → vez do outro. Hermes usa `hermesDraw` e `hermesReturn` no lugar de `draw`.
- **Voltar a jogada** (`undoPlay`): na etapa `draw`, antes de comprar, a carta volta para a mão e tudo fica como antes dela. Reivindicação não volta, nem Hermes, que já compra. No clássico não há, porque a compra é automática.
- **Limite:** ninguém fica mais de uma especial à frente do oponente.
- **Pedra cheia não se resolve sozinha:** quem está na frente reivindica na própria vez (no empate, quem completou primeiro).
- **Prova da reivindicação:** só contam as cartas normais não vistas. Especial que ninguém jogou não impede; carta no descarte conta como vista.
- **Passar** é permitido a quem não pode jogar carta normal, e automático para quem não tem ação nenhuma. Quem passa não compra. Dois passes seguidos encerram a partida: as pedras abertas são decididas em ordem (`settleDeadlock`).

| Carta | Efeito |
|---|---|
| Safira (2) | Qualquer cor e força. Cada jogador só pode ter uma na mesa por vez (pedra conquistada conta); se a sua for descartada, por Odin ou Ares, pode jogar a outra |
| Pearl / Topaz | Força 7 / força 1, 2 ou 3, em qualquer cor |
| Anulação Mística | A pedra vale só pela soma |
| Simetria Mística | A pedra pede 4 cartas de cada lado (`sideSize`) |
| Hermes | Compra 3 e devolve 2 ao fundo do baralho de cada uma |
| Odin | Move uma carta sua para outra pedra, ou a descarta |
| Ares | Descarta uma carta do oponente |
| Loki | Traz uma carta normal do oponente para o seu lado |
| Nyx | Na próxima vez do oponente, as cartas dele em pedras sem dono ficam viradas para ele, que também não reivindica. Ele só fica sabendo quando a vez chega: até lá, `viewFor` esconde o aviso e a carta no descarte |

Cor e força dos diamantes são sempre as melhores possíveis, calculadas por `bestHand`; o jogador não escolhe.

## Estrutura

Monorepo com pnpm workspaces e Turborepo.

- `packages/shared`: regras puras, sem I/O, usadas pelos dois lados. **Fonte única das regras.**
  - `deck.ts` (baralho, `HAND_SIZE`, `shuffle`), `createStones.ts` (`STONE_COUNT`, `LONG_STONE_COUNT`, `CARDS_PER_STONE_SIDE`)
  - `checkScore.ts` (bônus e nome da combinação), `stoneReducer.ts` (joga a carta e resolve a pedra), `winCondition.ts` (`findWinner`, `findMatchPoints`)
  - `gameEngine.ts`: estado e validação de uma partida, puro e testável. Roda no servidor **e** no modo local
  - `mode.ts` (`GameMode`, tamanho da mão), `specialCards.ts` (cartas e `listSpecialMoves`, a única fonte de alvos válidos), `bestHand.ts` (melhor leitura de um lado, com diamantes ou incompleto)
  - `faceDown.ts` (cartas que Nyx esconde do próprio dono)
  - `claimStone.ts` (quando uma pedra pode ser reivindicada), `turn.ts` (onde se pode jogar e de quem é a próxima vez)
  - `protocol.ts` (mensagens, `PlayerView`, `parseClientMessage`), `comboExamples.ts` (exemplos do modal de regras)
- `apps/worker`: servidor no Cloudflare Workers, com Durable Objects via `partyserver`.
  - `index.ts`: `GameRoom`, a ponte entre WebSocket, engine e storage. 1 sala = 1 Durable Object
- `apps/web`: React + Vite + Tailwind 4 + Motion.
  - `src/mp/`: cliente online (socket, identidade, links de sala)
  - `src/view/pages/`: `Home`, `Room` (online), `Board` (local)
  - `src/view/components/`: peças visuais compartilhadas
  - `src/sound/`: sons da partida (Web Audio, sem biblioteca) e a escolha de mudo
  - `src/view/motion/`: animações do tabuleiro (Motion) e o ponto de onde a carta foi jogada

Import das regras: `@shared/<arquivo>`. O alias está nos `tsconfig.json` e em `apps/web/vite.config.ts`.

Não há biblioteca de rotas. `App.tsx` decide pela URL: `?room=<id>` abre a sala, `?local=1` o modo local, e o resto a Home.

## Como o modo online funciona

1. O cliente abre um WebSocket em `/parties/game-room/<sala>` e envia `join` com seu `playerId` (UUID no `localStorage`).
2. O primeiro a entrar recebe `top`, o segundo `bottom`; com os dois, as cartas são distribuídas. O mesmo `playerId` recupera o assento. Um terceiro recebe `room-full`.
3. O cliente envia `placeCard`, `claimStone` ou `rematch`; no modo especial, também `playSpecial`, `drawCard`, `undoPlay`, `returnCards` e `pass`. O servidor valida, salva e manda a **cada jogador** a sua própria `PlayerView`.
4. O cliente só desenha a última `PlayerView`; não há atualização otimista.

Fases: `waiting` → `playing` → `finished` → (revanche) `playing`.

### Invariantes do servidor: não quebrar

- **Informação oculta:** `viewFor` nunca expõe a mão do oponente nem a ordem dos baralhos, só contagens (no modo especial, também quantas cartas da mão são especiais). `special` é copiado campo a campo (`undo`, por exemplo, guarda a mão de quem jogou): não espalhe o estado interno. Sob Nyx (`veil`), o dono recebe cartas em branco no lugar das suas (`hideCards`), com pontos zerados: nada no cliente pode depender do valor delas sem checar `isFaceDown`. No modo local, a mesa é a visão de quem joga, e as cartas somem para os dois.
- **`playerId` é a credencial do assento.** Não o coloque na `PlayerView`, na URL do socket nem em logs.
- **O servidor não confia no cliente.** Mensagem nova passa por `parseClientMessage`, e a regra é checada no engine.
- **Toda mudança de estado precisa de `persist()` antes do broadcast.** O objeto hiberna (`hibernate: true`) e perde a memória; `onStart` o reconstrói do snapshot. Campo novo no engine deve entrar em `snapshot()` e `restore()`, tolerando snapshots antigos sem ele.
- **Compare conexões por identidade, não por `id`.** Quem reconecta reutiliza o id.
- **`connected` não é persistido:** é recalculado a partir dos sockets vivos.
- **Alarme:** só existe um por sala. Com o relógio correndo, ele marca o fim da vez; senão, é a expiração, renovada para 24h a cada gravação: ao disparar, a sala sem conexões é apagada. O engine não tem temporizador: recebe a hora (`now`) e diz quando acaba (`deadline`).
- **Tempo restante, não horário:** a `PlayerView` leva os milissegundos que faltam, porque o relógio dos aparelhos pode estar errado. O servidor dá 1s a mais do que mostra, pela demora da rede.

### Detalhes do cliente

- `top`/`bottom` são assentos. No online, **o seu lado é sempre desenhado embaixo**, seja qual for o assento; no local, as posições são fixas.
- `maxEnqueuedMessages: 0` é proposital: uma jogada na fila sairia antes do `join` e seria recusada. Offline, o tabuleiro fica bloqueado.
- Erros trafegam como `GameErrorCode`; o texto fica em `ERROR_LABELS`, em `Room/index.tsx`.
- `room-full` é permanente na tela; os outros erros somem após 4s.
- Animações usam `m.*` de `motion/react-m`, dentro de `BoardMotion`; `motion.*` lança erro (`strict`). A carta jogada voa da mão até a pedra (`cardOrigin.ts`); a do oponente sai da mão virada no topo, e a comprada sai do baralho (`anchors.ts`).
- `useTurn` conduz a vez nos dois modos: carta (`useCardSelection`), depois a pedra ou, para os deuses, uma carta da mesa e o destino. `StoneBoard` desenha as pedras e `TurnBar` é a faixa do modo especial. Não há arraste, de propósito: funciona mal no celular.
- `side` (`up`/`down`) é onde algo é desenhado; `player` (`top`/`bottom`) é o assento. As peças visuais só conhecem `side`.
- Ao resolver uma pedra, a ordem é: carta pousa, `ComboBadge` mostra a combinação, `StoneMarker` cresce, encosta nas cartas do vencedor e ganha uma aura. Os atrasos são coordenados (`settleDelay.ts`); mudou um, reveja os outros. Pedra reivindicada se move na hora.
- `TurnCorner` reúne os baralhos, o descarte e o aviso da vez: faz parte do cabeçalho em telas pequenas e vira um painel no canto em telas grandes (variantes `tall` e `roomy`, em `index.css`).
- As cartas especiais da mão podem ser lidas a qualquer momento, também fora da vez, e as normais têm a mesma aparência e o mesmo balanço de sempre: só não são selecionadas (`aria-disabled`, não `disabled`). `useTurn` só oferece alvos na etapa `play` de quem joga.
- `HelpPanel` explica a carta especial acima da mão; textos, palavra-chave (`EffectText`) e cores ficam em `specialLabels.ts`. No celular cabem o título e duas linhas. Na hora de comprar, `DrawButtons` orienta quem é novo com um texto logo acima da faixa, que tem altura fixa; em telas baixas, só a primeira linha.
- A altura da página é sempre `dvh`, nunca `h-screen`: no Safari do iPhone, `100vh` ignora a barra do navegador, que cobre a mão. Em telas baixas as cartas de cada pilha ficam mais juntas (`--pile-*`, em `index.css`).
- A mesa de 9 pedras tem colunas mais estreitas: a variante `nine` (em `index.css`) reúne os ajustes. Mudou o tamanho de uma carta da mesa, reveja as duas.
- As gravuras são caras de desenhar no Chrome. Por isso as cartas da mão e da mesa ficam em camadas próprias (`will-change`), e a carta em voo também, só durante o voo. Meça o desempenho com a placa de vídeo ligada: o Chrome headless a desliga por padrão e esconde o problema.
- Em telas largas (variante `wide`), a mão cresce com a altura da janela (`WIDE_HAND_HEIGHT`, em `CardsPlayer`), só até onde a mesa e as duas mãos do modo local ainda cabem.
- Toda carta tem gravura, moldura e luz (`.foil-*`, em `index.css`), completas na mão e discretas no resto. Há uma gravura por naipe e uma por categoria de especial. As normais são propositalmente mais simples: só a própria cor, sem purpurina, sem `mix-blend-mode` nem brilho em laço (pode haver mais de 50 na tela). As gravuras são máscaras SVG em `src/view/assets/foil/`. O verso (`CardBack`) é uma imagem SVG por baralho, em `src/view/assets/back/`, que esconde os traços finos quando desenhada muito pequena. O logo (`GameLogo`) é feito com as mesmas cartas. A luz segue `--foil-x`/`--foil-y` e a inclinação, `--tilt-x`/`--tilt-y`: o mouse as move (`foilTilt.ts`) e, no toque, a carta selecionada as anima. Na selecionada, uma luz corre pela moldura, na cor da carta (`--glow`). Para a gravura não embaçar no Firefox, a carta da mão mede pixels inteiros e pares, só tem perspectiva enquanto se inclina (`--depth`) e, inclinada, é desenhada maior e encolhida (`--larger`: 4 no Firefox, com leve suavização, e 1,5 nos outros; mais que isso serrilha os traços), menos em telas densas, como as de celular. A ampliação só é desfeita depois que a carta assenta, junto com `--depth`; antes disso, a gravura pisca quando o mouse sai. Cada navegador combina `zoom` e `cqw` de um jeito: mudou algo aí, confira os tamanhos no Chrome, no Firefox e no WebKit. Confira isso com uma captura da tela: a do navegador automatizado redesenha a página e esconde o problema.
- Na vez de cada um, "Em risco" marca as pedras que o adversário já pode reivindicar (`threatened`, em `useTurn`). Usa só cartas viradas para cima, então não revela nada.
- `TurnClock` fica sob o placar e só mostra o tempo; quem age é o servidor. Precisa tolerar `clock` ausente, de um servidor antigo.
- O site pode ser instalado (`public/manifest.webmanifest`, ícones em `public/icons/`) e abre em tela cheia. Não há service worker, de propósito: um site guardado no aparelho poderia ficar incompatível com o servidor. No iPhone, o app instalado e o Safari não dividem o `localStorage`, então são jogadores diferentes.
- As tags para buscadores e para o link compartilhado ficam em `index.html`, com o endereço do site escrito à mão (também em `robots.txt` e `sitemap.xml`): mudou o domínio, troque nos três. Em salas (`?room=`), a página sai da busca e perde o `canonical`, porque o menu de compartilhar do celular o usaria no lugar do convite.
- `MatchResult` cobre a tela no fim da partida, some sozinho ou no primeiro toque e nunca bloqueia cliques (`pointer-events-none`).
- Os sons saem da diferença entre duas `PlayerView` (`cuesBetween`, em `cues.ts`), não dos toques: assim a jogada do oponente também soa. Os atrasos acompanham as animações; mudou uma, reveja o outro. O navegador bloqueia o áudio até o primeiro toque, e o que não pôde tocar é descartado. Gravações CC0 do Kenney em `sound/files/`.
- O botão "Nova partida" aparece 5s após o fim e exige os dois conectados.

## Modo local

`Board/components/BoardContext` roda o mesmo `GameEngine` do servidor no navegador, com o assento no lugar do `playerId`. O fluxo do turno existe só no engine. Nada é salvo: recarregar a página perde a partida.

## Comandos

Na raiz:

```bash
pnpm install
pnpm dev                 # web + worker (porta 8787)
pnpm dev:worker:docker   # worker em container, para glibc < 2.32
pnpm typecheck && pnpm test && pnpm build   # rodar antes de concluir uma tarefa
pnpm --filter @cardgame/shared test         # um pacote só
```

- `VITE_PARTY_HOST`: host do worker, sem protocolo. Em produção, precisa existir **no momento do build** do site.
- `pnpm deploy:worker` publica o servidor. Só com pedido explícito.
- Mudou `protocol.ts` de forma incompatível? Publique worker e web juntos.
- Depois de mudar dependências, quem usa Docker roda `docker compose build worker`.

## Onde mexer

| Tarefa | Arquivos |
|---|---|
| Bônus ou combinação | `checkScore.ts`, `comboExamples.ts`, `comboLabels.ts` em `apps/web` |
| Carta especial | `specialCards.ts`, `gameEngine.ts` (`applySpecial`), `specialLabels.ts`, `SpecialSymbol.tsx`, `SpecialCardFace.tsx` |
| Condição de vitória | `winCondition.ts` |
| Tamanho da mão, pedras, cartas por lado | constantes em `deck.ts`, `mode.ts` e `createStones.ts` |
| Nova cor de carta | `card.ts`, `deck.ts`, `colorVariants`, `COLOR_NAMES` e `FOILS` em `CardFace.tsx`, símbolo em `CardSymbol.tsx`, gravura em `assets/foil/` e `index.css` |
| Nova mensagem do cliente | `protocol.ts` (tipo e parser), `gameEngine.ts`, `index.ts` do worker, `GameActions` em `useTurn.ts`, `useServerGame.ts`, `BoardContext` |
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
