# PASTALICIOUS — Image Style Bible

> Every generated image must inherit this exact visual grammar so all photography reads as a single bespoke editorial shoot in one sunlit-to-candlelit Italian dining room.

## Core Prompt Prefix

```text
Photorealistic luxury editorial food photography, Italian fine-casual restaurant, warm directional window light from upper left, handmade matte ceramic plates in cream and terracotta, linen napkins, aged marble and dark walnut surfaces, fresh basil, cherry tomatoes, parmesan, olive oil, flour dust, natural imperfect plating, shallow depth of field, rich appetising colour, sharp focus, no text, no logos, no watermarks, no hands unless specified, no cartoon or illustrated look.
```

## Variant Rules

1. **Hero / Menu Card (`3:2` or `4:5`)**:
   - 45-degree editorial angle or intimate close-up, warm directional highlights from upper left, soft warm shadows to lower right, shallow depth of field.
2. **Overhead Top-Down (`1:1`)**:
   - Perfectly overhead flat-lay, handmade circular ceramic plate centered and filling ~88–92% of the frame on a clean flat neutral cream-linen backdrop, evenly lit from upper left for seamless circular masking in the rotating table and Build-Your-Table plate slots.
3. **Ingredient Cutouts (`1:1`)**:
   - Single isolated ingredient (sweet basil leaf, aged Parmigiano shard, ripe cherry tomato, black peppercorns) centered on a pure uniform white background (`#FFFFFF`) with crisp edges for clean alpha keying.
4. **Full-Bleed Kitchen & Interiors (`3:2` or `16:10`)**:
   - Warm walnut, aged marble, hand-trowelled plaster, deep wine and espresso tonal harmony, candid craftsmanship or inviting candlelit ambience.

## Optimization & Budget Targets

- Primary format: **WebP** (`quality ~78`) + **AVIF** (`quality ~52`)
- Responsive widths: `480`, `960`, `1600` (`2400` for full-bleed hero table & kitchen stages)
- File size caps: `<= 400 KB` per asset (`<= 600 KB` for full-bleed assets)
- LQIP: `<= 24px` blurred WebP base64 data URI per image
