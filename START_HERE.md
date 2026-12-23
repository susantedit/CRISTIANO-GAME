# Start here

This is "Ronaldo: The Journey to Greatness", a playable documentary game.

To carry on in a new Claude session, say:

> Read START_HERE.md, context/MASTER_CONTEXT.md and context/NEXT_SESSION.md, then continue with the next task.

1. `context/MASTER_CONTEXT.md` - what the game is, the rules, where everything lives.
2. `context/NEXT_SESSION.md` - the exact next task and how to do it.
3. `context/KNOWN_BUGS.md` and `context/PENDING_TASKS.md` - what is left.

Run it: `python -m http.server 8137` in this folder, then open http://localhost:8137
Test a scene without a browser: `node tests/smoke.js <world> [json options]`
Git on this drive: `git -c safe.directory=H:/website/cristiano <command>`
