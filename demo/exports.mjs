// Public sample content for the team replay. Never add private or live data here.
export function showcase() {
  return {
    title: 'A team for everyday life.',
    people: [
      { name: 'Dot', role: 'Chief of staff', avatar: 'chief-of-staff' },
      { name: 'Atlas', role: 'Fitness coach', avatar: 'fitness-coach' },
      { name: 'Muse', role: 'Calendar assistant', avatar: 'calendar-assistant' },
      { name: 'Sage', role: 'Reviewer', avatar: 'reviewer' },
    ],
    steps: [
      'Dot → Atlas · Plan three 25-minute workouts.',
      'Muse → Atlas · I found five free windows.',
      'Sage → Atlas · Wednesday is five minutes short.',
      'Atlas → Sage · Switched to Saturday. All three fit.',
      'Dot → Owner · May I book the three workouts?',
    ],
  };
}

export function blueprint() {
  return `# Agent Board · Synthetic starter

Start a private dry run using fictional data only. Ask for one outcome, the permitted inputs, boundaries, cadence and budget. Use one existing assistant by default and start each run manually. No permissions or accounts transfer.

## Responsibilities

- Chief of staff — coordinate the request and surface permitted decisions.
- Fitness coach — propose three sessions using free windows only.
- Calendar assistant — return availability without event subjects or invitees.
- Reviewer — check feasibility and request corrections. A self-check must be labeled.

## First run

Try three 25-minute workouts, keeping Friday free. Ask for manual windows if missing. Check duration, distinct days and fit. Give the owner the draft and wait. Do not create events. Provide a fresh handoff with the outcome, uncertainty, next action and fallback. Keep private conversations in their original tools.
`;
}

export function download(blob, filename) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
