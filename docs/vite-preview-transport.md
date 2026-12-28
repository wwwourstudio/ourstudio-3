# Vite 8 preview transport — one HTTP listener
The AI Studio development preview reported a Vite client WebSocket rejection. The public production app and Dojo runtime status are separate paths; this change does not qualify general Dojo execution or deploy anything.

The pinned Vite 8.4.6 middleware server previously selected client port 24678 even though `hmr:false` was already deliberately configured. The lockfile and transformed client were examined in the baseline; native Chromium actually connected to port 24678 on localhost (where that second port is reachable). A managed single-port HTTPS preview cannot be assumed to expose this additional port.

The development-only Express HTTP server now explicitly owns Vite's WebSocket handler. The client receives no fixed override and uses the page's current port, protocol and host. HMR behavior remains unchanged. The production static server branch is unchanged. No WebSocket-enablement bypass, origin rewrite, browser error suppression, provider credential change, or private preview request was added.
This requires the existing preview reverse proxy to support the WebSocket upgrade on the same origin. Actual Google AI Studio proxy behavior must be verified by opening/reloading its preview after pulling the change; no claim was made that the private cloud proxy is qualified.

References: [Vite 8 WebSocket configuration](https://v8.vite.dev/config/server-options#server-ws), [Google AI Studio build flow](https://ai.google.dev/gemini-api/docs/aistudio-build-mode).

Local regression, locked dependencies: `npm run lint && npm run build`, then `node --import tsx tests/browser-vite-preview.mjs` and `node --import tsx tests/browser-vite-preview.mjs --production` with `PLAYWRIGHT_MODULE` and `CHROMIUM_EXECUTABLE` pointing at the local browser installation. Prototype baseline was run with `--baseline` before applying the source change.
The test binds actual entrypoint to loopback and blocks external HTTP requests. Any Firestore unavailability warnings in this test are expected from that isolation; they are independent of Vite.
