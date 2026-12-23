# Technical architecture

## Engine decision: Godot 4 for the native app (23 December 2026)
| | Runs on this PC | Android | Verdict |
|---|---|---|---|
| Unity 6 | Editor asks for 8 GB RAM; this PC has 8 GB with about 1 GB free, C: is full, needs an account and licence | Yes | Too heavy here |
| Unreal 5 | No: HD Graphics 4000 is far below what the editor needs | Yes | Not possible here |
| Godot 4 | Yes with the Compatibility (OpenGL) renderer; one portable program on H: | Yes: signed AAB, 64-bit | Chosen |
| Web page in a WebView | Yes | The owner ruled it out | Rejected |

Godot is free (MIT), needs no account, and one project exports to Android and the web.
Not proven yet: that Godot 4 opens on this HD 4000 driver, and that exported scenes import cleanly. Test these first.

## Google Play (read 23 December 2026)
New apps must target Android 16 (API 36) since 31 August 2026:
https://support.google.com/googleplay/android-developer/answer/11926878
Still to confirm on the official pages: 16 KB memory pages for the Godot version used, and the closed-testing rule
for new personal accounts.

## Moving scenes from the web game to Godot
Worlds are built by code in `js/world-*.js` from plain data (group, colliders, anchors, goals, light). Plan: a small
exporter page writes each world as GLB plus a JSON file with colliders, anchors, goals, spawn and light; Godot loads
both. Instanced meshes and custom shaders (crowd, sky) do not travel in GLB and need Godot versions.
