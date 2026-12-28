# OurStudio wordmark font
The brand uses the same existing shared BrandLogo component in the homepage and builder. Its actual 'Kodchasan' bold face is now served locally and preloaded; a Google Fonts CSS request no longer supplies the brand. Network-blocked testing verifies the loaded face, not only a declared CSS family.

## Source and license
Official Google Fonts repository: https://github.com/google/fonts/tree/main/ofl/kodchasan
- Exact source https://github.com/google/fonts/blob/main/ofl/kodchasan/Kodchasan-Bold.ttf, Git blob c3607fec1c5bb7a440f36a78372b39344a00c7b6, SHA-256 2cd93da17fb98eea83461cde3b4fd99f0bc33c7a3df7a5c8d668d64bd1c6f223.
- Original license https://github.com/google/fonts/blob/main/ofl/kodchasan/OFL.txt, Git blob c75485344270842444dd605b175664a92b94e056, original SHA-256 b1958132ff727bd74409aa37ec0abbe4be13b1b379e1210e6fb77fc608c607d5; retained byte-for-byte as public/fonts/Kodchasan-OFL.txt.
- Copyright 2018 The Kodchasan Project Authors (https://github.com/cadsondemak/Kodchasan), SIL Open Font License 1.1. The license's copyright line contains no reserved-font-name declaration.
- Metadata confirmed static, normal, weight 700: https://github.com/google/fonts/blob/main/ofl/kodchasan/METADATA.pb, Git blob 295b5ff2e9c5d5ce68706cc3066fb65dc12cb94f.

## Transformation
The original TTF is subsetted with fontTools pyftsubset, retaining metadata, layout features, original license and glyph outlines, using U+0020-007E, U+00A0-00FF and U+2000-206F. The exact bundled asset has 213 mapped characters, 35,052 bytes, SHA-256 147b2588ced93bba85fbdeb8aa67d0c0bf0ef75fa74dcd09d157171b86f74246. Non-Latin text is not included in the new local Latin face, which serves the Latin OurStudio wordmark; optional customer-selected fonts remain separate from the mark. This is font redistribution under OFL, not a new proprietary logo font or a substitute.

Production browser test: build then run CHROMIUM_EXECUTABLE=/path/to/chromium node --import tsx tests/browser-brand-font.mjs. External network is intentionally blocked. Actual FontFaceSet loaded an exact local 700 face; canvas measured different glyph widths from fallback; homepage and builder computed weight and normalized tracking match.
