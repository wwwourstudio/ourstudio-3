# Reviewed motion leaves · local React preview
This is an isolated module in OurStudio, not a new application template. A site preview can add the two independently reviewed, versioned visual capabilities as editable leaves. It does not modify App, existing capability registry, Axiom runner, canonical Dojo authorization, Firebase, hosting or publishing.

## Call contract
Use `motionRecipe(id)` to discover exact recipe metadata, `requestMotionDraft(id, scope, typedParameters)` to form a request, and `prepareMotionDraft(request, expectedScope, localApproval)` to validate the exact recipe/version/source pin and owner/project/revision. The caller must supply genuine scope and permission from its existing authenticated owner flow; this local module does not authenticate identity, mint a grant, or authorize canonical Neo execution. `VerifiedMotionPreview` re-validates that draft and scope on render. It refuses unknown keys/recipe/revision, arbitrary executable source, unknown types, out-of-range values, and insufficient kinetic text/surface contrast. No hidden network, writes, or shared compute. The inline status indicates actual WebGL2 local rendering or static fallback, not a physical GPU or production authorization.

```tsx
const scope = {ownerId:'owner-id',projectId:'project-id',revision:2};
const approval = {...scope,permission:'local-preview' as const,approvedDeviceCompute:false};
const request = requestMotionDraft(MOTION_IDS[0],scope,{
  seed:41, colors:['#1c2b21','#647b4e','#c3ae6f','#eedfb8'],
  stroke:8, combine:0, blend:0, stage:23, animate:false
});
const result = prepareMotionDraft(request,scope,approval);
if (result.ok) {
  // Mount independently in an owner-approved site preview leaf.
  return <VerifiedMotionPreview draft={result.draft} scope={scope} approval={approval}/>;
}
```

- Organic Ink: four owner-authored hex stops; seed, 5–11px stroke, five combine / six blend modes, 24 stage choices, animation toggle. Local WebGL2 only on explicit local device approval. 32×32 vertex grid, quarter prepass, 0.2-scale blur, two hatches, pixel grain/masks, final palette LUT. Parameter change does not rebuild shaders. Downscaled bounded drawing buffer, ambient suspended offscreen/document hidden/reduced; context loss or denied consent uses static gradient. No physical GPU benchmark.
- Kinetic Type: five owner-authored bounded text words, checked text/surface contrast, 300–1200 ms duration, ambient switch. One scoped React headline composed of five motion branches. No arbitrary HTML. WAAPI intro → rest, optional ambient and replay. Pause doesn't re-run intro. Native reduced state is readable unsplit copy; unsupported animation falls back.

## Dependency and source boundary
Each recipe pins a SHA-256 digest over named renderer files and the shared preview dispatch component in manifest order. `verifiedMotion.test.ts` checks exact digest, scope controls, typed rejection, immutable parameter output and non-production status. The previous independent source+evidence receipts and upstream public MIT repo pins are in `registry.ts`; license notices preserved. The earlier tutorial stage explorer and multi-route demo are not embedded as templates. Here the reusable leaves are isolated renderers with typed parameters. No imported third-party agent skills or GSAP. No source material is sent anywhere.

Promotion still requires canonical scoped Axiom/Dojo adapter, independent runtime verifier bound to owner/project/revision, device permission policy, and production render/release qualification. The local patch must not masquerade as canonical execution or mark a site as published. A real app route/graph renderer must explicitly import the component and feed verified project state; this isolated patch does not wire App.

## Independent test witness
The browser harness mounts both capability leaves in an ordinary React site preview (not standalone tutorial pages), edits parameters, validates actual readPixels hashes, verifies one leaf edit does not modify sibling pixels, same three shader-program builds across edits, owner revision mismatch refusal, explicit no-WebGL-before-consent, compact responsive geometry, actual kinetic intro/rest rendered pixels, no pause re-intro, reduced/fallback/forced context loss. A source pin alone does not prove a render; the independent test is separate evidence.
