# Owner-local photographic image generation qualification

Status: **unqualified / not enabled**. The existing image, image edit and photographic AI paths remain unavailable; the new vector designer is deterministic explicit geometric authoring, not a learned image model. Cloud test computer has no exposed hardware GPU and cannot qualify this path. No model weights were downloaded. A CPU upscaler does not qualify text-to-image.

## Candidate manifest (source evidence only)

The [Segmind Tiny SD model card](https://huggingface.co/segmind/tiny-sd) describes a distilled Stable Diffusion 1.x pipeline from Realistic Vision V4, trained at 512 pixels, with CreativeML OpenRAIL-M license. Its published benchmark is on an A100, not on the owner's device. It is an evaluation candidate, not an approved commercial integration. The upstream [metadata](https://huggingface.co/api/models/segmind/tiny-sd?blobs=true) was fetched without weights; source revision `cad0bd7495fa6c4bcca01b19a723dc91627fe84f` and weight asset identities were:

| Component | Source bytes | SHA-256 (upstream LFS) |
| --- | ---: | --- |
| text_encoder/pytorch_model.bin | 246187869 | f99d8915149c782551f7d14aae5ca0b6e76a6e94d30e5dc86a349b228fbf92ad |
| unet/diffusion_pytorch_model.bin | 646923637 | c9b63e57cb1479c946c73bf5484bc1a823dbe565158ea0ee40015a18844d9f29 |
| vae/diffusion_pytorch_model.bin | 167407857 | 279228e5296858f5d330db506ff6a51fdcad0d69f87634b5e9133406110af9bf |

Weights alone: 1,060,519,363 bytes (~1.06 GB decimal), plus tokenizer/configuration (~1.6 MB). Actual GPU memory and speed remain unknown. The source only publishes PyTorch .bin weights; do not execute arbitrary pickle checkpoints on a customer computer. In an isolated trusted conversion environment, qualify safe tensor loading and convert into non-executable, pinned weight formats; record exact digests and byte sizes of ALL output artifacts. Confirm licensing/attribution and use restrictions for distribution before making model available. No automatic download, no remotely supplied executable or model code, no unapproved model substitution.

Native first-choice evaluation: [Candle Rust Metal/CUDA Stable Diffusion example](https://github.com/huggingface/candle/blob/main/candle-examples/examples/stable-diffusion/README.md) or [stable-diffusion.cpp](https://github.com/leejet/stable-diffusion.cpp), whose [quantization guidance](https://github.com/leejet/stable-diffusion.cpp/blob/master/docs/quantization_and_gguf.md) gives memory estimates for its supported models, NOT proof of this particular distilled architecture or Mac. Test exact UNet architecture compatibility, not generic Stable Diffusion branding. Browser candidate [ONNX Runtime WebGPU execution provider](https://onnxruntime.ai/docs/tutorials/web/ep-webgpu.html), or [MLC Web Stable Diffusion](https://github.com/mlc-ai/web-stable-diffusion/); qualify weights, graph/operator coverage, memory binding, browser support and device separately. Native C++/Metal and ONNX WebGPU are different from the existing Rust/wgpu exact-integer compute kernel. None of these are yet connected or verified for this candidate.

## Dependency graph and admission

1. Explicit owner request → intent/asset/target revision and approved local-only GPU consent (first Generate click; white popup with sprout); no sharing or upload. GPU probe, runtime build identity and asset manifest must all pass. Model download consent is separate and displays exact bytes; use owner-local asset cache, not project/server copy.
2. Pinned tokenization/text encoder → conditioning; pinned RNG/seed + schedule → initial latent and timestep list. Conditioning/initial state may be cached only within exact owner, model, seed and prompt scope.
3. U-Net denoise + scheduler step → next latent, repeated in dependency order. Each step depends on its predecessor; arbitrary network tiles are not assumed separable. Cancel, memory cap and deadline enforce before another step.
4. Verified VAE decode → image; color conversion, dimension check and local compression/export follow; do not upscale automatically unless a separate upscaler was selected. Preserve source; web copy at most 1920×1080. Local GPU generation does not require shared compute or a remote inference provider.
5. Verify output receipt before applying to the site: owner/site, canonical Dojo → scoped Neo job identity, exact revision/target, manifest/runtime/backend/device/seed/steps/options, measured elapsed/peak memory, image bytes/dimensions/hash, checks and output provenance. No stale, wrong-site or expired result accepted; no silent publishing. This is nondeterministic/numerically variable evidence across devices, not a byte-identical replay promise.

## First real benchmark (blocking)

- Qualify a genuine physical GPU on the owner device, not software renderer or an adapter capability flag alone. Log exact device, backend, driver, memory budget, runtime/weights hashes, actual GPU work/timing, and any CPU fallback. No automatic CPU generation fallback on GPU-only policy.
- Install/use a vetted local runtime only after owner approves exact model footprint; deny generation before consent, fail closed on missing weights or unsupported hardware. Model/asset retrieval is separate from generation; run synthetic prompts with external network blocked after provisioning.
- Generate two different approved 512×512 stills, e.g. red apple on dark stone and blue ceramic vase against white, at same seed; repeat one under same declared configuration. Verify actual decoded dimensions, nonblank/distinct pixel statistics, resource bounds, artifact hash, semantically plausible photoreal result by visual inspection; a hash or entropy alone does not prove quality. Record cold/warm execution time and actual accelerator memory. No synthetic vector substitution.
- Test cancellation, resource/admission failure, corrupted weight digest, wrong scope and revision, replay, no network inference/upload, and refusal to apply stale results. Record proof alongside output without including private prompt in shared learning. Qualify local desktop and browser paths independently.

Only after passing exact runtime, device and model qualification should photorealistic image controls become enabled. The local vector tool has no neural network, GPU requirement or remote generation dependency and is independently available now.
