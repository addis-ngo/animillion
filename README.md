# One Animillion

A daily pixel-art anime trivia runner. No runtime AI or external art requests. The game uses Canvas 2D, vanilla JavaScript and a Node serverless handler. Sprites are drawn procedurally from the supplied Ichigo and Deku references. Press Start 2P is bundled under the license in public/font-license.txt.

## Play locally

Open dist/index.html in a modern browser, or use Node 22+ and Python 3 to run npm run dev and visit http://localhost:8080. Use Scenarios to preview every landmark. The preview embeds the full answer bank and keeps the run in local browser storage. Clearing site data clears that run. Run npm run preview after edits to regenerate dist.

## Deploy with server-side validation

1. Extract the archive and commit the contents to a private GitHub repository. Keep package.json, api, bank.json and public at the repository root. Never commit .env files with real values.
2. Import the repository into Vercel. Use Other, build command npm test and output directory public. The included vercel.json sets these values. The separate dist folder is only for local play.
3. Create an Upstash Redis database. Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN in Vercel environment settings. Use separate databases for previews and production. Redeploy after changing variables.
4. Check that POST /api/game returns the session state, that refreshing an active round retains its deadline, and that bank.json is not served publicly. Complete a run before promoting a release. Without Redis the server build displays Reconnect.

Daily sets are deterministic by UTC day. The private preview uses the device clock. The server build uses anonymous cookies, server time, a request limit and atomic Redis writes. A different browser or cleared cookie starts a separate session. No cross-device profiles. The Vercel API has no dependency on the preview host.

## Maintenance

Run npm ci and npm test. Tests exercise data structure, typo handling, 100 schedules, perfect runs, skips, timeouts, duplicate submissions and scene drawing for both viewport sizes. Browser testing is separate.

Edit bank.json to add accepted aliases and answers. Rarity is editorial. The bank is incomplete, so review reports before expanding. The report control prepares text to copy locally. Freeze the bank during a puzzle day. Publish changes at UTC rollover and bump the Redis key version for incompatible changes. The scheduler depends on array order and category sizes.

public/art.js contains the ordered route tables, sprites and scenery. Each entry is meters, story label and scenery type separated by vertical bars. Several arcs share scenery with different positions and palettes. public/rules.js controls distances, timers, matches and daily prompts. public/app.js manages sound, UI, previews and browser state. The server uses the same scoring rules. The web preview and Vercel build keep separate saves.

## Deku route

The nine backgrounds are rendered in heroWorld in public/art.js. Thresholds are 0, 300, 700, 1200, 1800, 2500, 3300, 4100 and 5000 meters. Each background has its own drawing logic. The combatArt routines use hand-coded pixel poses adapted from the supplied reference art. Stain appears in every third alley. The entrance features the U.A. glass towers and blue gate. In Kamino, All Might holds his victory pose next to the fallen All For One. Overhaul guards the villa gate. Shigaraki, Dabi, Toga, Twice and Spinner confront Gigantomachia in the Paranormal Liberation forest. The original reference sheet is not bundled. Preview run scrolls the scene independently of live distance.

## Full-screen run

The scene continues behind the horizontal timer, answer field and Run button. The title moves left after the first prompt and fades back on completion. The question is centered over the environment. Results include a View answers control. The date occupies the right HUD position because distance already measures score.

The Final War landmark uses a floating circular U.A. campus with two glass towers, suspension cables and translucent yellow panels. Background actors share pixel face and outline helpers in combatArt. In Scenarios, select Deku and preview Final War at 5,000 m.

## Test release 6

Play Again restarts the same daily set with a fresh clock and zero distance. The first completed set of answer rows stays in firstRun during testing. To disable testing, change TEST_REPLAY in public/rules.js to false, update the replay test for the disabled state, regenerate dist and redeploy. The flag controls both the browser button and server validation.

Kamino includes the raised fist and updated costume. The villa features Eri next to a smaller Overhaul. Lady Nagant aims at the runner from the rooftop in Dark Deku. The floating U.A. platform is anchored to the upper right.

## Release 8

The travel plan in public/art.js allocates 1.2 seconds plus 3.5 ms per meter and 1 second per crossed landmark. Adjacent scenes scroll side by side. Only their outermost columns supply the colors for a narrow connecting strip. Arc names appear only in the scenario picker. The running surface fades into the controls. The prompt is centered in the viewport. Reduced motion and Skip animation remain available. To preview a single transition, select the immediately following landmark in Scenarios. Larger jumps in the preview selector still go directly to the requested scene.

## Release 9

Ichigo and Deku share nine distance milestones from 0 to 5,000 m. The picker preserves their previous IDs, 1 and 2. New players and former custom runners start with Ichigo. Select Scenarios and choose a landmark to preview it without changing your score.

## Release 12

Turn Back the Pendulum features Shinji and Hiyori in a moonlit forest at 1,800 m. The indexed sprite artwork in public/art.js adapts selected figures from the player-supplied Bleach sheet. Aizen retains the wings from the canyon reference. Yhwach's mantle and the hero route costumes use the earlier character references.
