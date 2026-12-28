# Account accessibility and site-title polish

Exact audited main: 89a9b168ab92e07d3ec1bbc451f99999173b8d45. No design shell or provider changes, no homepage/attach/shader changes. Existing builder preview regression passed at desktop/768/390/320; original menu/preview controls, mobile navigation, hidden inspector/history inertness, local export and no generated content. Existing site connections, publish and domain flows passed 1440/390/320. All browser requests outside loopback were blocked.

Measured baseline defects from local synthetic account fixture:
- Profile tablist had four keyboard tab stops; ArrowRight did not select/focus next tab; no associated tabpanel. The defect occurred at all three widths.
- The 320px My Sites published title "Published example" had text width 125px and available width 112px, producing ellipsis despite short title.

Changes: stable managed account tab header across view changes, roving tab stop with Left/Right/Home/End and explicit tabpanel labeling; keep existing brief Studio loader inside the active panel to avoid removing keyboard focus or navigation. Increase tabs to a 40px min target. Retain modal focus trap. Site labels now wrap with full text; hide redundant Edit/Open action words on narrow displays (icon and accessible button/link content retained) for title room. Desktop keeps existing action labels. No account, authentication or publishing logic changed.

Post-fix Chromium metrics at 1440/390/320: one tab stop, ArrowRight selects/focuses My sites; associated tabpanel, end/home/wrap keyboard navigation and Escape focus restore passed. Title scroll/client 420/420,225/225,155/155 respectively. Existing account-page fixture and compiled auth containment tests pass all widths; compiled release slideout unavailable/readback test passes; TypeScript and Vite build pass. Synthetic fixtures are not signed-in production accounts; Firebase traffic blocked. No actual login, settings mutation, provider calls or deploy.
