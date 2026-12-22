# Storytelling for short films made in code

## Slideshow or film? Check before you build

A draft is a slideshow if most of these are true:
- every scene is a headline plus a table, list or diagram
- nothing on screen causes anything else on screen
- there is no person, place or time of day
- the camera never moves; scenes only fade in and out
- you could read the whole thing as a PDF and lose nothing

A film has at least: a person in a place at a moment, one visible cause → effect, a camera move, a reveal, and an ending that resolves what the opening showed.

## Launch-film structure (60–100 s)

| Beat | Share | Job | Example |
|---|---|---|---|
| Cold open | ~10% | Show the world the product lives in, no product yet | Camera pulls back from a robot arm over a whole organisation; approved models light up |
| The moment | ~12% | One person does one ordinary thing | Friday 17:40, a developer adds one line that calls an outside API, hits enter |
| Consequence | ~15% | Make the unseen visible; let it spread | A glowing packet leaves through the window to an unknown cloud; warning rings appear across the map |
| Name it | ~3% | One sentence, full screen | "This is Shadow AI." |
| Reveal | ~9% | Product name, one-line promise | Wordmark letter by letter; "See every AI. Keep it on an approved path." |
| Capabilities | ~40% | 3–4 beats, each a verb and an action in the world | See (radar sweep finds rings) · Stop (container bounces off a gate; request gets redacted at a gateway) · Decide (phone tap approves a block, line snaps, Undo) · Prove (evidence cards fly into a ledger) |
| Close | ~11% | Return to the opening image, now resolved; thesis line; end card | Rings turn teal and join the registry; "Let's pilot it" |

For an explainer, keep the same spine but give the capability beats more time and allow one diagram scene, built up step by step with a highlighted path, not shown all at once.

## Copy rules

- One idea per super. 3–8 words. Big (60–130 px at 1080p). Words arrive one by one (kinetic type), and leave before the next idea.
- Verbs for capabilities: See / Stop / Decide / Prove, not "Discovery module".
- Use the audience's own words for the problem, the product's words only after the reveal.
- Small print (illustrative data, sources) goes in a corner at 18–20 px.
- Keep claims honest: if something acts after the fact, don't animate it as stopping things beforehand. A film that overclaims hurts trust, especially for a trustworthy-AI or safety product.

## Visual language

- Pick 2 meaning colours and keep them: e.g. teal = approved/existing system, claret = risk/new product action, amber = warm light or warnings. A dark ground makes glow readable.
- Draw simple flat shapes (rects, circles, paths). Silhouettes, windows with sunset gradients, a steaming mug, a sticky note with a deadline give a scene life cheaply.
- Give the world idle motion (blinking LEDs, signal arcs, a moving conveyor) so stills don't feel frozen.
- Camera: start close on a detail, pull out to the whole; push in to enter a close-up; follow a moving object. Clamp so the edges never show.
- Cuts: go through black (0.3–0.5 s) between sets; these are also the render segment boundaries.
- Text over busy art needs a scrim (a gradient behind the words).

## Timing

- 30 fps. Hold a super at least 2 s plus 0.25 s per word.
- Leave 0.5–1 s of stillness after each important action so it lands.
- If there will be narration, write the script first, generate speech, read its timestamps, and place beats on those times.
