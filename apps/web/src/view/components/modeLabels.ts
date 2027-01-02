import { LONG_STONE_COUNT, STONE_COUNT, type StoneCount } from '@shared/createStones'
import { TURN_SECONDS, type GameMode } from '@shared/mode'

export const MODE_LABELS: Record<GameMode, string> = {
  classic: 'Clássico',
  special: 'Com cartas especiais',
}

export const LENGTH_LABELS: Record<StoneCount, string> = {
  [STONE_COUNT]: `Normal · ${STONE_COUNT} pedras`,
  [LONG_STONE_COUNT]: `Longa · ${LONG_STONE_COUNT} pedras`,
}

export const timeLabel = (mode: GameMode, isTimed: boolean) =>
  isTimed ? `${TURN_SECONDS[mode]} s por vez` : 'Sem limite'
