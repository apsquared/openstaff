import test from 'node:test';
import assert from 'node:assert/strict';
import { boardsFrom, boardList } from '../server/boards.mjs';
import { taskResponse } from '../server/tasks.mjs';
import { initial, change, hasBoard } from '../demo/team.mjs';
import { setupSheets } from '../demo/sheets.mjs';
import { writeSetup, readSetup } from '../demo/setup-file.mjs';

const env = {CROSSWALK_BOARD:'life-b', CROSSWALK_KEY:'KEY_LIFE', CROSSWALK_BOARD_2:' biz-b ', CROSSWALK_KEY_2:'KEY_BIZ', CROSSWALK_BOARD_4:'shared', OTHER:'x'};
const ask = (headers = {}) => new Request('https://example.invalid/api/personal-tasks', {
  headers:{'X-OpenStaff':'personal', 'Sec-Fetch-Site':'same-origin', ...headers}});
const apply = (state, ...actions) => actions.reduce(change, state);

test('Numbered boards use the first key unless they have their own, and only names are listed', () => {
  const boards = boardsFrom(env);
  assert.deepEqual(boards.map(b => [b.board, b.key]), [['life-b','KEY_LIFE'], ['biz-b','KEY_BIZ'], ['shared','KEY_LIFE']]);
  assert.deepEqual(boardList(boards), {first:'life-b', boards:['life-b','biz-b','shared']});
  assert.deepEqual(boardsFrom({}), []);
  // A blank key counts as none. Without any key, a board has none.
  assert.equal(boardsFrom({...env, CROSSWALK_KEY_2:' '})[1].key, 'KEY_LIFE');
  assert.equal(boardsFrom({CROSSWALK_BOARD_2:'biz-b'})[0].key, undefined);
  // Without a first board, no board is assumed.
  assert.equal(boardList(boardsFrom({CROSSWALK_BOARD_2:'biz-b', CROSSWALK_KEY_2:'k'})).first, null);
  // A repeated board keeps its first key. Account-wide feeds are never offered.
  assert.equal(boardsFrom({...env, CROSSWALK_BOARD_3:'life-b', CROSSWALK_KEY_3:'other'}).length, 3);
  assert.deepEqual(boardList(boardsFrom({CROSSWALK_BOARD:'inbox', CROSSWALK_BOARD_2:'a/b'})), {first:null, boards:[]});
});

test('Each request reads one configured board with that board’s key', async () => {
  const reads = [];
  const options = {local:true, boards:boardsFrom(env), read:async (...args) => { reads.push(args); return {tasks:[]}; }};
  const status = async headers => (await taskResponse(ask(headers), options)).status;
  assert.equal(await status(), 200);
  assert.equal(await status({'X-OpenStaff-Board':'biz-b'}), 200);
  assert.equal(await status({'X-OpenStaff-Board':'shared'}), 200);
  assert.deepEqual(reads, [['life-b','KEY_LIFE'], ['biz-b','KEY_BIZ'], ['shared','KEY_LIFE']]);
  // One key may open every board, but unlisted boards are still refused, and never swapped for another one.
  for (const name of ['other', 'BIZ-B', 'inbox', '__proto__', 'life-b, biz-b']) assert.equal(await status({'X-OpenStaff-Board':name}), 404);
  assert.equal(reads.length, 3);
  options.boards = boardsFrom({CROSSWALK_BOARD_2:'biz-b', CROSSWALK_KEY_2:'KEY_BIZ'});
  assert.equal(await status(), 503);
  options.boards = boardsFrom({CROSSWALK_BOARD_2:'biz-b'});
  assert.equal(await status({'X-OpenStaff-Board':'biz-b'}), 503);
  assert.equal(reads.length, 3);
});

test('The board list needs the site password and never holds a key', async () => {
  const password = 'synthetic-password-for-testing';
  const options = {boards:boardsFrom(env), password, list:true};
  assert.equal((await taskResponse(ask(), options)).status, 401);
  const auth = {Authorization:'Basic ' + Buffer.from('openstaff:' + password).toString('base64')};
  const text = await (await taskResponse(ask(auth), options)).text();
  assert.match(text, /biz-b/);
  assert.doesNotMatch(text, /KEY_/);
  const mode = process.env.OPENSTAFF_MODE;
  try {
    delete process.env.OPENSTAFF_MODE;
    assert.equal((await (await import('../api/boards.js')).GET(ask())).status, 503);
  } finally { if (mode !== undefined) process.env.OPENSTAFF_MODE = mode; }
});

test('A snapshot belongs only to an area that has not chosen a board', async () => {
  const options = {local:true, snapshot:{mode:'snapshot', tasks:[]}};
  assert.equal((await taskResponse(ask(), options)).status, 200);
  assert.equal((await taskResponse(ask({'X-OpenStaff-Board':'life-b'}), options)).status, 404);
  assert.deepEqual(await (await taskResponse(ask(), {...options, list:true})).json(), {first:null, boards:[]});
});

test('Two areas never share a board', () => {
  let state = apply(initial(), {type:'addArea', id:'biz', name:'Business'});
  assert.deepEqual(state.areas.map(hasBoard), [true, false]);
  state = apply(state, {type:'setBoard', id:'life', board:'life-b'}, {type:'setBoard', id:'biz', board:'biz-b'});
  assert.deepEqual(state.areas.map(a => a.board), ['life-b', 'biz-b']);
  assert.throws(() => change(state, {type:'setBoard', id:'biz', board:'LIFE-B'}), /belongs to Life/);
  for (const board of ['', 'a/b', 'a b', '<b>', 7, undefined]) assert.throws(() => change(state, {type:'setBoard', id:'biz', board}), /Unknown board/);
  // “No board” is remembered for the original area, so it doesn't reconnect by itself.
  state = apply(state, {type:'setBoard', id:'life', board:null}, {type:'setBoard', id:'biz', board:null});
  assert.deepEqual(state.areas.map(hasBoard), [false, false]);
  assert.deepEqual(state.areas, readSetup(writeSetup(state)).areas);
});

test('The setup sheet names the board, and changing it marks the sheet', () => {
  const part = state => setupSheets(state)[0].parts[0];
  let state = apply(initial(), {type:'addAssistant', id:'d', name:'Duet'},
    {type:'addTeammate', id:'t', areaId:'life', assistantId:'d', name:'Trainer', template:'fitness-coach', status:'ready'});
  assert.doesNotMatch(part(state).text, /board “/);
  state = change(state, {type:'copied', key:setupSheets(state)[0].key, parts:[part(state)]});
  assert.equal(setupSheets(state)[0].status, 'current');
  state = change(state, {type:'setBoard', id:'life', board:'life-b'});
  assert.match(part(state).text, /Ours is “life-b”/);
  assert.equal(setupSheets(state)[0].status, 'changed');
});

test('A setup file keeps boards and refuses bad ones', () => {
  const state = apply(initial(), {type:'setBoard', id:'life', board:'life-b'}, {type:'addArea', id:'biz', name:'Business'}, {type:'setBoard', id:'biz', board:'biz-b'});
  assert.deepEqual(readSetup(writeSetup(state)), state);
  for (const board of ['life-b', 'a/b', {}]) {
    const file = JSON.parse(writeSetup(state));
    file.areas[1].board = board;
    assert.throws(() => readSetup(JSON.stringify(file)), /damaged/);
  }
});
