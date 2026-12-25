# How Lanes organizes the sidebar

Projects with open questions or failures come first, then projects with the most recent activity. Projects with no active sessions come last, in alphabetical order. Within a lane, questions and failures come before pinned sessions, then everything else follows recent activity.

A lane starts open while its sessions are active and for three days after the last activity. Click its initial to override that on this device.

## Sessions and leads

A session can show its current step, active subagents, a question, or the reason it failed. Hover over a row for quick actions, or open its menu. **Wake now** and **Bring back** undo snoozing and settling respectively.

Each project can have one lead. **Make lead** moves that session to the header, with `@project` beside it. Snoozing the lead temporarily restores the project header. Settling it removes its lead status.

## Documents and settings

Documents and boards appear in their project’s lane. Sessions and documents without a project appear under **No project**. Switch the sidebar to show all things to see project settings in their lanes and Pi-wide settings under **Global**.

## Development

Use Node.js 26.15.1 or later.

```sh
npm ci --ignore-scripts
npm run check
npm test
npm run test:page
```

`contract.ts` defines the stored marks and lists. `lanes.ts` sorts sessions into lanes, and `grouping.ts` handles snoozing and settling. `lane.tsx`, `session-row.tsx`, and `things.tsx` render the sidebar.

Pi Roam’s `RailRowView` handles menus, renaming, and dragging. Check `lanes.module.css` and `session-row.module.css` against its markup after Pi Roam upgrades.
