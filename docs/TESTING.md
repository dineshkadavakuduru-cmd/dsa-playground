# Browser testing

Run the browser suite against the production build with `TEST_SERVER=prod`
and `npm run test:e2e`. Both Playwright configs default to zero retries.
Tests wait for rendered frames, scene labels, controls, or other real readiness
signals; time-based playback checks advance the browser clock explicitly.
The lazy Big-O test releases the paused request and drains its JavaScript
interceptors before the browser closes, so teardown cannot dispose a response
while a handler is still reading it.
Lab replay checks wait for the renderer and its labels before installing
the playback clock. They verify each fresh scenario clipboard write and
its serialized model directly, independently of the short-lived copy label.

## M1 WebGL skip

The heap reset test read `.node-label` with a one-shot `count()` immediately
after clicking Run. The state update can precede React Three Fiber's DOM
overlay mount, so `count() === 0` caused a skip even when WebGL worked.
The M1 release run reported one such skip; the same test passed three
consecutive focused reruns. The reset test now waits for all six labels,
advances playback to frame two, and verifies the exact original labels after
reset. A missing WebGL scene fails this test. The separate no-WebGL test
intentionally disables WebGL and verifies the fallback.

The N-Queens lesson opens on an empty board, so that frame has no node
labels. Its visual check waits for the renderer, verifies the board is
unlabeled, and steps to the first placement to verify the `Q` label before
checking the canvas.

To audit the deployed production site at mobile width without starting a local
server, set `TEST_BASE_URL` to its URL and run:

```sh
npm run test:e2e -- tests/a11y-responsive.spec.ts --grep '375px' --retries=0
```

Use the matching release checkout so the test selects the deployed routes.
