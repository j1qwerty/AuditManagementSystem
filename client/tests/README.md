# Workflow demo browser test

Run from the client directory:

    pnpm install
    pnpm build
    npm install --prefix tests --no-package-lock
    ./tests/node_modules/.bin/playwright install chromium
    npm --prefix tests test

On Windows use tests\node_modules\.bin\playwright.cmd install chromium.
The test starts its own Vite server on port 4179. The browser test clicks Demo all workflows, runs each of the 12 walkthroughs in order at an accelerated pace, verifies the actual saved records in the isolated browser database, checks that the original session remains intact, then checks pause/resume/stop. A missing UI control fails the test with the active walkthrough step, rather than silently skipping it.

No browser automation library is bundled with the React application. The test dependencies live only in this folder.


Individual walkthroughs: `node --test tests/workflow-individual.test.mjs` from `client` after installing the tests dependencies and Chromium. Set `DEMO_GROUP=0`, `1`, or `2` to select a shard. The combined sequence still verifies cross-workflow outcomes and workspace isolation. Generate the checked-in Word and Markdown guides with `node client/scripts/generate-guide.mjs` from the repository root.
