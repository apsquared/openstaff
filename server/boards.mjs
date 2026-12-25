// Which boards this server may read, and the key for each. Browsers get names only.
// CROSSWALK_BOARD is the first board. More end in _2 to _20. CROSSWALK_KEY is used
// for all of them, except a board with its own key, such as CROSSWALK_KEY_2.
const reserved = /^(inbox|notes|popular|sent|agents)$/i;
export const isBoard = name => /^[a-z0-9_-]{1,100}$/i.test(name) && !reserved.test(name);

export function boardsFrom(env) {
  const boards = [];
  for (let n = 1; n <= 20; n++) {
    const end = n === 1 ? '' : '_' + n;
    const board = env['CROSSWALK_BOARD' + end]?.trim();
    if (board && !boards.some(b => b.board === board))
      boards.push({board, key:env['CROSSWALK_KEY' + end]?.trim() || env.CROSSWALK_KEY?.trim(), first:n === 1});
  }
  return boards;
}
export const boardList = boards => ({
  first:boards.find(b => b.first && isBoard(b.board))?.board ?? null,
  boards:boards.map(b => b.board).filter(isBoard)
});
