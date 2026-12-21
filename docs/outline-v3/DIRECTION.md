# Design direction v3: "Roots to Summit"

## Subject (grounded in the brief)
Dr. Arpan Upadhyaya is a Nepal-based family business researcher (PhD, succession), an educator, and Principal of Apollo International College.
The site's job is to make scholars, families in business and institutions understand one idea: **continuity across generations is designed.**

## Concept
The whole site is a climb **from roots to summit**, built on two images from his own world:

- **The banyan** (South Asia): its aerial roots grow down and thicken into new trunks, until the tree stands on many trunks. It is a literal picture of succession, and stands for **resilience**.
- **The Himalaya** (Nepal): the slow climb, and the first dawn light, alpenglow, touching the summit. These stand for **patience** and **pinnacle**.

The page background shifts as you scroll, from deep cedar (roots) through granite and snowline to alpenglow at the end (summit).

## Palette: "Deodar, Lichen & Alpenglow"
| Name | Hex | Meaning |
|---|---|---|
| Deodar | `#17251F` | Himalayan cedar, *deva-daru* ("timber of the gods"); lives for centuries. **Resilience.** Anchor colour. |
| Granite | `#36403B` | Mountain bedrock. Secondary dark, body text on light. |
| Lichen | `#B5BEA4` | Grows millimetres a year on Himalayan rock, and is itself a partnership of two organisms, like family and business. **Patience.** |
| Snowline | `#ECEFE8` | A cool, clean light base (deliberately not cream). |
| Alpenglow | `#EFB394` → `#F7D9C2` | The first light on the summit. **Pinnacle.** Used as light (glows, gradients, the sunrise), never as a flat button colour. |
| Gurans | `#A3243A` | Rhododendron (*lali gurans*), Nepal's national flower; red is auspicious in Nepal. Used once per screen at most (focus, the live dot). |

## Type
- **Bricolage Grotesque** (variable: weight 200–800, width 75–100, optical size 12–96). Used for display, and animated: headlines "grow" from light and condensed (a seedling) to wide and heavy (a trunk). The type itself carries the growth idea.
- **Literata** (variable serif made for long reading): body text, essays, citations.
- **Noto Serif Devanagari**: Nepali words used as large, quiet texture: पुस्ता (generation), जरा (root), निरन्तरता (continuity).
- No monospace labels, no all-caps eyebrows, no "·" strings, no "→" on buttons, no single-italic-word accents.

## Motion
- Library: **GSAP 3.13+** (free for commercial use, including ScrollTrigger and SplitText) and **Lenis** for smooth scrolling, installed from npm and self-hosted. Canvas or WebGL for the generative pieces.
- One orchestrated moment per screen. Motion either answers the visitor (drag, hover, select) or tells the story (growth, the climb). No fade-up on every block.
- `prefers-reduced-motion`: show the final state of each piece, with no animation.

## Review against generated-design defaults (what changed from v2, and why)
- v2 used cream + serif + oxblood + hairline rules + mono labels. That is three of the five common traits of generated design → **replaced** with a cool snowline base, a variable grotesque, and alpenglow light instead of a flat accent.
- v2 used identical cards for every section → **replaced** with a different, meaningful interaction per section (root network, growth tree, climb path, drag timeline).
- v2 numbered things that were not sequences → numbering is now used only for real sequences (generations, research questions, the advisory process).
