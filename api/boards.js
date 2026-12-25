import { taskResponse } from '../server/tasks.mjs';
import { boardsFrom } from '../server/boards.mjs';

export function GET(request) {
  if (process.env.OPENSTAFF_MODE !== 'personal') return new Response(null, {status:503});
  return taskResponse(request, {
    boards: boardsFrom(process.env),
    password: process.env.OPENSTAFF_PASSWORD,
    list: true
  });
}
