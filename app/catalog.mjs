import { SHAPES, EYES } from './fur.mjs';

// The agents and roles people can pick. To add one, add a line here. A role also gets a line in jobs.mjs.
// space: what an agent calls a separate place for each role. An agent without one gets all its roles in one text.
// alone: how to ask it to check the board without being opened. Without one, it gets the usual words in plan.mjs. heads: what to know before you do.
// onCode: the same two for a role that works on code, if they differ. A role like that has code:true.
export const AGENTS = [
  {id:'duet', name:'Duet', mark:'Du', color:'#1f6f8b', about:'A separate channel for each role', good:'It keeps each role in its own channel.', place:'a new Duet channel', space:'channel',
    connect:'Open crosswalk.to/agents/claude-duet, choose “Add to Claude”, then Connect.'},
  {id:'muse', name:'Muse', mark:'Mu', color:'#7a4fa3', about:'Side chats for everyday things', good:'It’s a good home for personal, everyday things.', place:'a new Muse side chat', space:'side chat',
    connect:'In Muse, open Settings, then Connectors. Find Crosswalk and choose Connect.',
    heads:'Muse may ask you to approve each check.'},
  {id:'dot', name:'Dot', mark:'Do', color:'#3a4356', about:'One chat with one set of notes', good:'It keeps one set of notes, so it can hold the whole picture.', place:'your Dot chat',
    connect:'Open crosswalk.to/agents/dots, choose “Add to ChatGPT”, install the plugin, then Connect.',
    alone:'Start whenever a post or task for you lands on our Crosswalk board. If you can’t do that, check it every hour from 9am to 9pm.'},
  {id:'grok', name:'Grok', mark:'Gr', color:'#9a5406', about:'A separate Bot for each role', good:'It can search X and the web.', place:'a new Grok Bot', space:'Bot',
    connect:'Open grok.com/connectors, choose New Connector, then Custom, and enter https://mcp.crosswalk.to.',
    alone:'Make a routine that runs every hour from 9am to 9pm.'},
  {id:'codex', name:'Codex', mark:'Cx', color:'#167350', about:'Works in a project’s folder', good:'It works directly in your project’s folder.', place:'AGENTS.md in the project’s folder',
    connect:'Open crosswalk.to/agents/codex, choose “Add to ChatGPT”, install the plugin, then Connect.',
    alone:'Set up an automation that runs every hour from 9am to 9pm.'},
  {id:'claude', name:'Claude Code', mark:'CC', color:'#b0413e', about:'Works in a project’s folder', good:'It works directly in your project’s folder.', place:'CLAUDE.md in the project’s folder',
    connect:'Run: claude mcp add crosswalk -s user --transport http https://mcp.crosswalk.to. Then open /mcp and sign in.',
    alone:'Create a cloud scheduled task that runs every hour from 9am to 9pm.', heads:'A cloud task may not have your files or your Crosswalk connection, so check both.',
    onCode:{alone:'Create a local scheduled task, not a cloud one, in the folder that holds my projects. Run it every hour from 9am to 9pm.', heads:'A cloud task may not have your code. A local one runs only while the Claude app is open and the computer with your projects is awake. If Claude can’t create it, add it in the app on that computer.'}}
];
// What each one looks like: the ground it stands on, the ink for words near it, its fur, its shape and its eyes. fur.mjs draws them.
// No two roles in a group share a shape, and only you are a plain circle.
const look = (ground, ink, fur, face, eyes) => ({ground, ink, fur, face, look:eyes});
const role = (id, name, group, about, limit, best, ...face) => ({id, name, group, about, limit, best, ...look(...face)});
// best: which agents suit the role, most suitable first.
export const ROLES = [
  role('chief','Chief of staff','Work','Keeps track of what needs you','Coordinate only. Never approve anything for me.',['dot','duet','muse'],'#e0bd72','#332d26','#f58a1f','diamond','lean'),
  role('research','Researcher','Work','Finds and checks information','Never contact or reply to anyone.',['grok','dot','duet'],'#eab1bc','#5d2c41','#f0609f','drop','big'),
  role('marketing','Marketing','Work','Drafts posts and copy','Drafts only. Never publish, spend or contact anyone.',['duet','dot','grok'],'#daad99','#4c3228','#ee5a36','flower','tall'),
  role('xgrowth','X growth','Work','Finds conversations to join and drafts posts','Drafts only. Never post, reply, follow or message anyone.',['grok','duet','dot'],'#b9c3d9','#28324a','#4b6bf0','cloud','keen'),
  role('seo','SEO and AEO','Work','Helps people find you in search and AI answers','Suggest changes only. Never publish or change the website.',['duet','grok','dot'],'#d3cf8a','#3d3a1c','#e9c21f','hexagon','round'),
  {...role('developer','Developer','Work','Finds and proposes fixes','Never deploy, delete data or use production access.',['codex','claude','duet'],'#a7c8d5','#2c4156','#2f9df0','square','sleepy'), code:true},
  role('reviewer','Reviewer','Work','Checks work before it goes out','Check and comment only. Never approve anything for me.',['dot','claude','duet'],'#ad9bc6','#33264c','#8350ee','arch','sleepy'),
  role('assistant','General Assistant','Personal','Helps with everyday things','Never book, buy or contact anyone without my OK.',['muse','dot','duet'],'#e3c3a6','#4a2f1d','#f2a477','cloud','big'),
  role('calendar','Calendar assistant','Personal','Finds free times','Return free times only. Never book.',['muse','dot','duet'],'#b8d7b4','#254a37','#3fbf6a','square','tall'),
  role('travel','Travel','Personal','Compares trips and options','Research only. Never book or pay.',['muse','grok','duet'],'#dbba8c','#573921','#a9683a','triangle','round'),
  role('meals','Meals','Personal','Plans meals and shopping lists','Suggest only. Never order or buy.',['muse','duet','dot'],'#c6d891','#304322','#9acb2b','drop','tall'),
  role('trainer','Trainer','Personal','Plans workouts','Prepare plans only. Never change a calendar.',['muse','duet','dot'],'#dca492','#562a22','#dc3a4c','star','keen'),
  role('health','Health','Personal','Prepares you for appointments','Never diagnose. Share nothing with other agents.',['muse','duet','dot'],'#afd0c0','#194639','#1fb893','arch','big'),
  role('money','Money','Personal','Summarizes spending','Read and summarize only. Never move money.',['muse','dot','duet'],'#a8c8ce','#1e4149','#17a3c4','hexagon','sleepy')
];
export const GROUPS = ['Work', 'Personal'];
export const YOU = {name:'You', ...look('#ffc861', '#3b2400', '#4f6a92', 'circle', 'tall')};

// Agents sign with these names, so none has a slash. Crosswalk recorded work signed “SEO / AEO (Duet)” under the app’s main name (seen December 27, 2026).
export const plainName = name => name.split('/').map(part => part.trim()).filter(Boolean).join(' and ').replace(/\s+/g, ' ');

// Agents and roles someone added by name. Faces come from the name, so they stay the same.
export const hash = text => [...text.toLowerCase()].reduce((h, c) => (h * 31 + c.codePointAt(0)) >>> 0, 7);
export const ownAgent = ({id, name}) => ({id, name:plainName(name), mark:[...name].slice(0, 2).join(''), color:'#546075', about:'Added by you', good:'You added this one.', place:'a new chat', connect:'Add https://mcp.crosswalk.to as a connector and sign in.'});
export const ownRole = ({id, name, group}) => ({id, name:plainName(name), group:GROUPS.includes(group) ? group : 'Work', about:'Added by you', limit:'Never publish, send, buy or delete anything without my OK.', best:[], own:true, ...faceFor(name)});
const shapes = Object.keys(SHAPES).filter(s => s !== YOU.face), eyes = Object.keys(EYES);
export function faceFor(name) {
  if (name === 'you') return YOU;
  const known = ROLES.find(r => r.name.toLowerCase() === name.toLowerCase());
  if (known) return known;
  const h = hash(name), tones = ROLES[h % ROLES.length];
  return look(tones.ground, tones.ink, tones.fur, shapes[(h >>> 4) % shapes.length], eyes[(h >>> 9) % eyes.length]);
}
