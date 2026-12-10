import type { ErrorCode } from '@last-card/shared';

const messages: Record<ErrorCode, string> = {
  BAD_PAYLOAD: 'That request was not valid.',
  ROOM_NOT_FOUND: 'No room with that code. Check the letters and try again.',
  ROOM_FULL: 'That room is full.',
  GAME_IN_PROGRESS: 'That game has already started.',
  ALREADY_IN_ROOM: 'You are already in a room.',
  NOT_IN_ROOM: 'You are not in a room any more.',
  NOT_HOST: 'Only the host can do that.',
  NOT_A_BOT: 'Only bots can be removed.',
  INVALID_SETTINGS: 'Those settings are not allowed right now.',
  INVALID_SESSION: 'Your seat could not be restored. Please join again.',
  NOT_ENOUGH_PLAYERS: 'You need at least 2 players to start.',
  GAME_NOT_STARTED: 'The game has not started yet.',
  INTERNAL_ERROR: 'Something went wrong on the server.',
  NOT_IN_GAME: 'You are not in this game.',
  GAME_OVER: 'The game is over.',
  NOT_YOUR_TURN: 'It is not your turn.',
  CARD_NOT_IN_HAND: 'That card is not in your hand.',
  ILLEGAL_CARD: 'That card does not match the color or symbol.',
  MUST_PLAY_DRAWN_CARD: 'After drawing, you can only play the card you drew, or pass.',
  WILD_FOUR_NOT_ALLOWED:
    'You can only play Wild Draw Four when you have no card of the current color.',
  COLOR_REQUIRED: 'Pick a color for your Wild.',
  ALREADY_DRAWN: 'You already drew this turn.',
  MUST_DRAW_FIRST: 'You have to draw before you can pass.',
  CANNOT_CALL: 'You can only call "Last Card!" when you are down to your last card or about to be.',
  INVALID_CATCH: 'Too late: there is nobody to catch.',
};

export function errorMessage(code: ErrorCode): string {
  return messages[code] ?? 'Something went wrong.';
}
