# Orbit Letters • 2027
A Thai New Year postcard with an original 20.7 second interactive web sequence. The recipient opens a sealed letter or reads it directly. The demo is available at /#demo.

## Run
Serve dist over HTTPS or localhost (e.g. python -m http.server 8000 --directory dist). No compilation or private credentials required. Vercel publishes dist. The backend uses the public Supabase publishable key and the policies in database/letters.sql. A letter is encrypted in the browser with AES-GCM using a newly generated 256-bit key. Keep the complete link private. The fragment includes the decryption key. Recipients can forward it, and anyone with the full link can read it. If storage fails a longer link carries the ciphertext too. There is no account, tracking, or automatic expiry.

## Scene
- main.js handles writing, preview, delivery and receiving. post.js handles storage. story.js handles shots and timing.
- space.js and light.js animate Blender geometry, atmospheric scattering, city lighting, impact and paper flight. The two rooftop shots use original still photography-style art with camera motion, an insert of the animated pen and the sender's text, subtitles and native Thai speech where installed.
- Run blender -b -P art/build.py from the repository root to regenerate dist/assets/orbit.glb. Draco is unnecessary. basic.js uses two baked views of the same spheres for devices without WebGL 2.
- Earth diffuse, clouds and light maps adapted from the Three.js examples planet textures. https://github.com/mrdoob/three.js/tree/dev/examples/textures/planets
- Three.js 0.180.0 with GLTFLoader bundled via esbuild, local Fontsource fonts and licenses in dist/assets/NOTICES.txt. Original score and stills.
