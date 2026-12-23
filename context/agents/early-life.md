# Early-life historian: notes

Last update: 23 December 2026

## Done

- `data/life-early.js`: seven chapters (home, madeira, andorinha, nacional, leaving, sporting, debut), seven memories each, 49 in all. 25 timeline entries, 1985 to 2003, no year missing. 24 people. 14 narration texts.
- `context/research/early-life.md`: claims, sources, confidence, disagreements, photo leads.

## Checked

- `node --check data/life-early.js` passes.
- A node test with a fake window loads the file: no memory, timeline entry or person without a source, memories 44 to 58 words, narration 48 to 61 words, no long dashes, no repeated ids.
- Loaded together with `data/life-career.js`: no repeated people or memory ids.
- Not checked: the text on screen in the game. No browser was used.

## Unfinished

- The Bleacher Report page behind `sporting-cart` (the "Ferrari" rubbish cart) is blocked here. It was read only through a search summary. Open it before release, or remove the memory.
- The Daily Mail interview of 2009 about the heart was read only as quoted by other sites.
- Most of the biography was read in the Russian edition, so its details are our translation.
- No free photo of him from 1985 to 2003 was found.

## Requests to the lead

1. `data/story.js` line 30: replace "a fee reported as 1,500 pounds". The better sources say Sporting cancelled a debt of about 22,500 euros. Also "three days" is disputed.
2. `data/story.js` line 54: say "his mother said a sort of laser", not a plain "used a laser".
3. `docs/SOURCES.md`: update the street sweeping row. The picture is from the 2015 film "Ronaldo". The paid job has no source.
4. Street sweeping scene: neighbours cleaning their own street, label `Dramatised`. Then show the memory `madeira-broom`.
5. The friend's sacrifice scene: use José Semedo and the extra bed (`sporting-semedo`), which is true. Show the Fantrau story only as a labelled memory.
6. Good playable moments with a source: picking up the stones when a car comes, patching the roof, the bakery at closing time, the phone card, reading the team list four times, the gym at one in the morning, burgers at closing time.
7. Dialogue between characters in these scenes would be invented. Please label it `Dramatised`.
