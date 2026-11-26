# Import

Import settings control how the editor and runtime load assets under `res://`.
Each importable file keeps a sidecar next to it: `asset.ext.import.json`.
Sidecars stay hidden in the File system tree.

## Supported assets

| Kind | Extensions | Settings |
| --- | --- | --- |
| Model | `.gltf`, `.glb` | Scale |
| Texture | `.png`, `.jpg`, `.jpeg`, `.webp`, `.ktx2`, `.hdr`, `.exr` | Generate mipmaps, compression hint |
| Audio | `.wav`, `.mp3`, `.ogg` | Loop, volume |

A new project seeds `res://assets/demo.gltf`, `demo.png`, and `demo.wav` with default sidecars.

## How to edit

1. Select one importable file in the File system dock.
2. The Inspector shows the Import panel.
3. Change fields and press **Apply** to write the sidecar.
4. Press **Reimport** to reload the asset through the loader and refresh every scene node tagged with that path.
5. For models and textures, **Place in Scene** adds a tagged node under World.

Binary files stay on disk and load through `/__editor/fs/raw`.
They are never stored in the UTF-8 text cache.

## Audio

Audio import settings are saved now so a later audio player can read them.
Reimport refreshes the in-memory audio registry.
This phase does not add an audio node.

## See also

[[Interface]]
[[Limits]]
[[Roadmap]]
[[Project settings]]
