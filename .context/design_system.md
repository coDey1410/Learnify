# Learnify Human-Crafted Minimalist Design System (`web_app/`)

## 1. Aesthetic Philosophy
Design Learnify with the restraint, typography, and tactile precision of **Linear**, **Read.cv**, and **iA Writer**.
- **FORBIDDEN ("AI Slop"):**
  - Never use purple/blue/cyan gradients, glowing neon drop shadows, or decorative background blobs.
  - Never use generic 3-column stat card grids at the top of dashboards.
  - Never use heavy card borders (`border-2`), oversized border radii (`rounded-3xl`), or scale-up hover bounces (`hover:scale-105`).
  - Never clutter list items with multiple colored badges, icons, and permanent buttons.

## 2. Color Palette (Warm Editorial Monochrome)
- **Light Mode (Warm Paper & Ink):**
  - Background Canvas: `#FAF9F6` (`bg-[#FAF9F6]`)
  - Elevated Surface / Modal: `#FFFFFF` (`bg-white`)
  - Primary Ink: `#111110` (`text-[#111110]`)
  - Secondary Muted Ink: `#6E6D6A` (`text-[#6E6D6A]`)
  - Hairline Border: `#E6E4DD` (`border-[#E6E4DD]`)
- **Dark Mode (Carbon & Chalk):**
  - Background Canvas: `#0A0A0B` (`dark:bg-[#0A0A0B]`)
  - Elevated Surface: `#121214` (`dark:bg-[#121214]`)
  - Primary Ink: `#EDEDEC` (`dark:text-[#EDEDEC]`)
  - Secondary Muted Ink: `#8A8A8E` (`dark:text-[#8A8A8E]`)
  - Hairline Border: `#222225` (`dark:border-[#222225]`)

## 3. Typography Rules (`next/font/google`)
Load and configure 3 distinct font roles in `src/app/layout.tsx`:
1. **Editorial Headings (`--font-serif` - `Newsreader` or `Instrument Serif`):**
   - Used for public article titles (`/p/[slug]`), profile names, and page headers (`tracking-tight font-normal`).
2. **UI & Body (`--font-sans` - `Plus Jakarta Sans` or `Geist`):**
   - Used for body copy, buttons, inputs, and logs (`text-[15px] leading-relaxed`).
3. **Data & Metrics (`--font-mono` - `JetBrains Mono` or `Geist Mono`):**
   - Strictly apply `font-mono tabular-nums text-xs` to all streak counts, durations (`45m`), dates (`Nov 15`), and heatmap tooltips.

## 4. Progressive Disclosure (Hiding Unnecessary Details)
- **Log Ledger Rows:** Render logs as a compact single-line table/list separated by `1px` hairlines (`divide-y divide-[#E6E4DD] dark:divide-[#222225]`). Show only `[6px Topic Dot]`, `Title`, and `Duration`. Reveal `Notes` on row click (smooth accordion) and reveal `Promote ↗` action only on row hover (`opacity-0 group-hover:opacity-100 transition-opacity duration-150`).
- **Status Dots Over Badges:** Represent post `moderation_status` as a 6px dot (`w-1.5 h-1.5 rounded-full`) with a hover tooltip rather than loud text pills. Only expand the AI `review_feedback` drawer when the author clicks a flagged (`NEEDS_REVISION`) post.
- **Zen Markdown Composer:** Keep `/compose` distraction-free (`max-w-2xl mx-auto`). Use a single floating segmented control (`Write` / `Preview`) and place Topic selection + Promote metadata inside a clean popover or subtle top metadata bar.

## 5. Micro-Interactions & Motion (`framer-motion`)
- Use `framer-motion` for all state transitions with snappy spring physics: `transition={{ type: "spring", stiffness: 450, damping: 32 }}`.
- Use `layoutId` for sliding active indicators on Topic Filter Chips and Navigation Tabs.
- Use `AnimatePresence` for expanding log notes, AI revision drawers, and modals.