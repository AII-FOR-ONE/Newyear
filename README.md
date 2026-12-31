# Orbit Letters • 2027

A Thai New Year letter with an original 21.65-second realtime 3D sequence. Use /#demo to try the recipient view.

## Run
Serve dist over HTTPS or localhost (e.g. python -m http.server 8000 --directory dist). Vercel publishes the prebuilt dist folder. No build step or private credentials needed. The backend uses the Supabase publishable key and policies in database/letters.sql. A letter is encrypted in the browser with AES-GCM using a newly generated 256-bit key. Keep the complete link private. The URL fragment includes the decryption key. Anyone with the full link can read or forward it. If storage fails a longer link carries the ciphertext too. There is no account, tracking or automatic expiry.

## Scene
- main.js handles writing and receiving. post.js handles storage. story.js handles timing, reduced motion, the original score and on-device Thai speech if available.
- model.js reads the named Blender objects in assets/stage.glb. projector.js runs a WebAssembly software rasterizer in a worker. A perspective camera, triangles with a depth buffer, UV maps, moving joints, vertex lighting and procedural materials produce the shots. The 2D context presents the finished frame and paints the text texture. Rendering resolution adapts to worker frame time.
- engine/actors.h stages the POV pen shot and rooftop. impact.h uses equal masses, radius 1, GM 1 and time unit sqrt(R³/GM). Integrate the closing orbit with velocity Verlet backwards from separation 2 and relative speed 1.22. First contact occurs at 12.12 s. The collision uses an approximation of the merged volume with axial deformation and damping. Ejecta are paired massless tracers in a softened central gravity field. The thermal front, light, plasma and orbiting paper are art-directed effects. Time is compressed. This is not a hydrodynamical or thermal simulation.

## Rebuild only if editing sources
- Install ziglang 0.13.0 in the active Python environment, then run sh engine/build.sh to regenerate dist/renderer.wasm.
- Blender 4.3.2 builds the mesh. Download the following CC0 MPFB core data files from https://github.com/makehumancommunity/mpfb2/tree/113dd36d0fc07068651ce4a9b12e9afd437e0f8e/src/mpfb/data into one directory, using their basenames. Use 3dobjs/base.obj, rigs/standard/weights.mixamo.json and targets/macrodetails/asian-male-young.target.gz. Set CAST_PATH to the absolute path of that directory and run blender -b -t 2 -P art/build.py from the repository root.
- Earth diffuse, cloud and night-light UV textures adapted from https://github.com/mrdoob/three.js/tree/dev/examples/textures/planets. Local Fontsource fonts and notices in dist/assets/NOTICES.txt.

## Smoke test
Test the letter editor, portrait and landscape shots, a long Thai letter, replay, skip and a round trip from a new link in a second browser. Repeat with reduced motion. Inspect the sky at 8.35 s, first contact, molten remnant and the foreground letter at 21 s.
