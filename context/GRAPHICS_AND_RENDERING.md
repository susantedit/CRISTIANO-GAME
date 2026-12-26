# Graphics and Rendering Architecture

Updated 26 December 2026.

## Implemented Techniques (`js/gfx.js`, `js/engine.js`, world builders)

1. **Advanced Terrain Displacement (`G.terrain.build`)**
   - Non-linear focus-warped grid up to `260x260` subdivisions on High (scalable up to `500x500`) concentrating vertex density near the playable area while keeping total scene triangles under 350k.
   - Combines ridged multifractal noise (`G.noise2.ridged`) for sharp mountain peaks/ridges with fBm (`G.noise2.fbm`) for rolling hills.
   - Generates separate faceted vertical cliff geometry (`vertical-cliffs`) along steep slope gradients.
   - `height(x, z)` uses the exact same deterministic noise functions as the visual mesh.

2. **Procedural 6-Layer Terrain Materials (`G.shaders.terrainMaterial`)**
   - `MeshStandardMaterial` patched via `onBeforeCompile` blending rock, moss, grass, soil, snow, and wet dark stones.
   - Driven by world elevation, surface steepness (`1.0 - vWorldNorm.y`), orientation (northness), and water proximity (`uWaterY`).
   - Uses 3 procedural noise scales (`0.018`, `0.095`, `0.85`) plus procedural normal/bump perturbation.

3. **Alpha-Cut Spruce Foliage (`G.foliage.spruceGeometry`, `G.foliage.spruceInstanced`)**
   - 512x512 procedural needle/twig cutout texture (`alphaTest: 0.42`, `DoubleSide`).
   - Up to 25 branch layers per tree (12 on Low, 20 on Medium, 25 on High), tapering toward the crown with golden-angle orientation variation and vertex wind sway.

4. **Large-Scale GPU Instancing (`G.foliage.grassField`, `spruceInstanced`)**
   - 4-variant instanced grass field (up to 10,500 instances on High, scaled by preset) with per-instance rotation, scale, color variation, and slope/water exclusion.
   - Instanced spruce trees and town/grove meshes with `frustumCulled = false` on terrain-wide batches.

5. **High-Quality Soft Shadows (`js/engine.js` `G._applyGfx`)**
   - Single primary directional sun (`G.sun`) with texel-snapped frustum following the player to prevent shadow shimmer.
   - `PCFSoftShadowMap` up to `4096x4096` (High, clamped to `maxTextureSize`), `2048x2048` (Medium), `512x512` `PCFShadowMap` (Low).
   - Cool-toned `HemisphereLight` ambient fill + ground contact shadow blobs.

6. **Subsurface Scattering (`G.shaders.patchFoliage`)**
   - View-dependent back-lighting (`pow(clamp(dot(viewD, -sunDir), 0.0, 1.0), 3.0)`) and rim wrap on instanced grass and alpha-cut spruce needles.

7. **Planar Water Reflections (`G.water.create`)**
   - Mirrored `PerspectiveCamera` rendering to an offscreen `WebGLRenderTarget` (`1024` High, `512` Medium, disabled on Low) with recursion guard (`mesh.visible = false` during reflection pass).
   - Schlick Fresnel reflection blending toward deep/shallow water colors when looking downward.

8. **Animated Water Normals (`G.water.create`)**
   - Three scrolling procedural noise wave layers moving in distinct directions, distorting both sun specular highlights and planar reflection UVs.

9. **Golden-Hour Volumetric Atmosphere & Gradient Sky (`js/engine.js`)**
   - Multi-stop sky gradient shader with sun disc, Mie scattering halo, drifting procedural clouds, and exponential distance/height fog.

10. **Emissive Lighting & Controlled Selective Bloom (`G.post`)**
    - Hand-written offscreen post-processing chain (`rtScene` -> bright-pass threshold `0.92` -> separable blur -> composite with subtle vignette) active on High only.
    - Warm emissive town windows (`emissiveIntensity: 1.5`) and stadium/street lights feed selective bloom without washing out the frame.

## Graphics Presets (`G.gfx`)
- `auto`: Detects GPU renderer string (`WEBGL_debug_renderer_info`), `deviceMemory`, `hardwareConcurrency`, and pointer type. Intel HD 4000 lands on `low`.
- `low`: `0.78` render scale, `512` shadow, no bloom, no planar reflection, `12`-layer trees, `18%` grass.
- `medium`: `1.0` scale, `2048` soft shadow, `512` planar reflection, `20`-layer trees, `55%` grass, SSS + mist.
- `high`: up to `2x` pixel ratio, `4096` soft shadow, `1024` planar reflection, `25`-layer trees, `100%` grass, SSS, selective bloom.
