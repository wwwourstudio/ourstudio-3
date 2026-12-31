# Optional owner-local native Neo execution
Uses frozen canonical Axiom teacher proposal pin c2cbb6109e4cbb66a634839ea9ac7df28638344c. This is NOT a trained website-code model, source writer, background processor or cloud service. Native local GPU uses wgpu/Metal only. Existing checked CPU/WebGPU browser runtime remains separate.
To compile on an owner-authorized Mac, use private temporary output; the assets are the pinned tracked repository inputs, and no executable is committed:
```sh
umask 077
dir="$(mktemp -d)"
python3 tools/native-neo-leaf/prepare.py "$dir"
(cd "$dir" && cargo build --locked --offline --release)
"$dir/target/release/ourstudio-neo-wgpu-leaf"
shasum -a 256 "$dir/target/release/ourstudio-neo-wgpu-leaf"
```
Fixture test: 12 canonical synthetic measured-state scenarios, 84 actual GPU dispatches, per-layer native Rust CPU check and independent full reference. One-shot input:
```sh
"$dir/target/release/ourstudio-neo-wgpu-leaf" --state .1 .2 .3 .4 .5 .6
```
Other native leaf, CPU-only: exact unique literal source replacement byte and digest check. This only checks the candidate, not project compilation, deployment, or owner authorization.
The operator can separately configure the existing local runtime's private launch config with `nativeNeoExecutable` (canonical real absolute path) and `nativeNeoSha256` (exact built executable digest). No Firebase billing or new grant. Existing owner and device authorization remain necessary for protected source. Do not add the private config or binary to Git. The native teacher route is explicit, owner-authenticated, current pinned local revision, measured-state only, foreground one-shot; the caller should cancel with AbortSignal on leaving scope. The source prepare/stage route adds native Rust verification to the already qualified exact source worker module; the normal stable source receipt ID and existing device grant/compile approval remain unchanged. No native code is started by background timers.
Actual hardware integration test:
```sh
NATIVE_NEO_TEST_EXECUTABLE="$(realpath "$dir/target/release/ourstudio-neo-wgpu-leaf")" NATIVE_NEO_TEST_SHA="<exact-sha256>" npx tsx --test tests/native-neo-leaf-native.test.ts
```
On Apple M1: 12 fixtures / 84 dispatches, 1.59e-7 max Rust-layer parity error, 1.83e-7 max independent fixture-reference error. A fresh six-value request did 7 actual Metal dispatches and matched the original canonical Python independent action. The actual loopback route integration fixture also verified protected source candidate and refused foreign/cross-origin/unauthorized source execution. No production integration or source authority is conferred by this fixture.

## Separate explicit Dojo chat capability
An operator may start the independent non-source native service using `npx tsx tools/start-native-neo-local.ts --config PRIVATE_FILE`. The explicitly approved mode-0600 local JSON file has exactly these fields: `explicitOwnerApproval` (true), `firebaseProjectId` (existing staging project), `firebaseApiKey` (existing public Firebase project key), `ownerUid` (existing verified dedicated owner UID), `nativeNeoExecutable`, `nativeNeoSha256`, `revision` (pinned 40-hex source revision). No GitHub key or device/source approval is used or granted. Do not commit or disclose the private config.
The service listens only on 127.0.0.1:8797, exact OurStudio HTTPS origin, exact owner verified through Firebase self-account lookup; no source, device, CI or graph writes. Chrome may ask the person to allow local loopback access: the real person must approve it, and the app fails closed on denial. In the authorized OurStudio chat, enter `Native GPU teacher: value1, value2, value3, value4, value5, value6`, substituting six actual measured [0,1] values. Only this explicit typed proposal runs; it does not infer missing measurements, perform generic website work or start background GPU tasks. Closing or stopping the foreground request cancels the browser-side request. The result is a digest-bound proposal receipt, never source or operator authority.
