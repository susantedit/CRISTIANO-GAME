# Career historian: notes

Covers August 2003 to 23 December 2026. Finished on 23 December 2026.

## Done

- `data/life-career.js`: 8 chapters (united, madrid, juventus, return, portugal, nassr, mindset, family) with 60 memories, 136 timeline rows, 35 people and 18 narration texts (in and out for the 8 chapters, plus final-in and final-out).
- `context/research/career.md`: totals with dates, the "no" rows of docs/SOURCES.md, what was left out, disputed points, and a table of every memory with sources and confidence.

## Checked

- `node --check` passes.
- A node test with a fake window: 6 to 8 memories per chapter, all 40 to 60 words, narration all 40 to 70 words, a source on every memory, timeline row and person, every year from 2003 to 2026 present, dates in order, no long dashes, plain ASCII.
- Loaded together with `data/life-early.js`: no memory id appears twice, no person id appears twice.
- Source links were called once. A few sites refuse automatic requests (Bleacher Report, Arab News, The Citizen, UEFA, some ESPN pages). Open those by hand before release.

## Not done, or not certain

- The Super Cup final of 23 December 2026 v Al Ahli had no result when this was written. The timeline row says so.
- Nothing was tested in the game or a browser. I only checked the data.
- Street sweeping still has no source.
- Memories marked B in the research file rest on one source, often the Wikipedia career article.

## Requests

1. **Load order:** load `data/life-early.js` before `data/life-career.js`. People and same-day timeline rows that are already there are then skipped. In the other order, six people and one row appear twice.
2. **docs/SOURCES.md:** update the "no" rows from section 2 of the research file.
3. **Names:** `life-early.js` writes accents in names, while `story.js` and this file do not. Pick one style. Check that the game font has the letters.
4. **Super Cup:** search for the result and update the last timeline row, `nassr-autumn` and the career totals if he scored.
5. **Counter in the game:** show 991 and add that Opta counts 990.
6. **Do not add** the Nepal donation, the promise to Hugo or the five naps. They are denied or wrong.
7. **Tell the owner** that legal allegations were left out, and why (section 3 of the research file). Also tell him that a published game about a real person, with his name and image, needs legal advice on rights before it goes to the Play Store.
8. **Children:** only Cristiano Junior is named. Please keep it that way in scenes and captions.
9. **`family-loss`:** two sentences on purpose. No game action, no score and no staged scene there, please.
