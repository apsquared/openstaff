// The one place for job templates: name, setup questions and fixed limit.
// blueprints/ROLES.md repeats them for readers, and tests/templates.test.mjs keeps
// the two identical. IDs match the catalog there. Do not reorder the questions of an
// existing template, because saved answers line up with them.
export const groups = {any:'For any area', personal:'Personal', work:'Work and business'};

export const templates = {
  'chief-of-staff': {name:'Chief of staff', group:'any', about:'Keeps track of what needs you',
    questions:['What should I coordinate?', 'When should I check in with you?', 'Who follows up if nobody answers?'],
    limit:'Coordinate only. Never use another teammate’s access or approve anything for me.'},
  'calendar-assistant': {name:'Calendar assistant', group:'any', about:'Finds free times',
    questions:['Which time zone and date range?', 'Which availability information may I use?', 'What requires your approval?'],
    limit:'Return free times only. Leave out event titles and guests. Never book.'},
  'fitness-coach': {name:'Trainer', group:'personal', about:'Plans workouts',
    questions:['How often and for how long?', 'What days or activities should I avoid?', 'Where can I get available times?'],
    limit:'Prepare plans only. Never change a calendar.'},
  'health-advisor': {name:'Health', group:'personal', about:'Prepares you for appointments',
    questions:['What do you want help preparing for?', 'What may I see, and what is off limits?', 'May any other teammate see a summary?'],
    limit:'Never diagnose or change treatment. Share nothing with other teammates unless I allowed it above.'},
  nutrition: {name:'Meals', group:'personal', about:'Plans meals and shopping lists',
    questions:['How many people and which meals?', 'What allergies, diets or dislikes must I respect?', 'What budget and cooking time should I plan for?'],
    limit:'Suggest meals and lists only. Never order or buy. Give no medical diet advice.'},
  travel: {name:'Travel', group:'personal', about:'Compares trips and options',
    questions:['Where, when and with whom?', 'What budget and preferences should I work within?', 'What should I check with you before suggesting?'],
    limit:'Research and compare only. Never book, pay or share passport details.'},
  finance: {name:'Money', group:'personal', about:'Summarizes spending',
    questions:['What do you want to keep an eye on?', 'Which summaries will you give me?', 'What should I bring to you straight away?'],
    limit:'Read and summarize only. Never move money, trade or ask for account numbers or passwords.'},
  marketing: {name:'Marketing', group:'work', about:'Drafts posts and copy',
    questions:['What are you promoting, and to whom?', 'What tone, facts and claims may I use?', 'Which channels, and how often?'],
    limit:'Drafts only. Never publish, spend or contact anyone.'},
  engineer: {name:'Engineer', group:'work', about:'Finds and proposes fixes',
    questions:['Which project should I work on, and what is the goal?', 'What may I read, run and change?', 'How should I show you that it works?'],
    limit:'Propose and test changes. Never deploy, delete data or use production access.'},
  reviewer: {name:'Reviewer', group:'work', about:'Checks work before it goes out',
    questions:['What should I review?', 'What standards or facts should I check against?', 'What must always be flagged to you?'],
    limit:'Check and comment only. Never approve anything for me. If the work came from this same assistant, call it a self-check.'},
  custom: {name:'Custom', questions:['What outcome should I own?', 'Which inputs may I use?', 'What are my limits and when should I ask you?']}
};
