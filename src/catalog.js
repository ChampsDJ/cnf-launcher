// CNF's settings as its F11 menu has them: names, descriptions, values, defaults and console presets.
const CATALOG = {
 "resolution": {
  "label": "Resolution",
  "desc": "The resolution the picture is upscaled to. Desktop is your screen's size at each start; a larger screen or one of another shape takes a restart. Menus and HUD keep their size and sharpness, and stay within 16:9 on wider screens.",
  "s": "",
  "t": "choice",
  "d": "desktop",
  "o": [
   [
    "desktop",
    "Desktop"
   ],
   [
    "3840x2160",
    "3840 × 2160"
   ],
   [
    "3440x1440",
    "3440 × 1440"
   ],
   [
    "3200x1800",
    "3200 × 1800"
   ],
   [
    "2560x1440",
    "2560 × 1440"
   ],
   [
    "2560x1080",
    "2560 × 1080"
   ],
   [
    "1920x1080",
    "1920 × 1080"
   ],
   [
    "1600x900",
    "1600 × 900"
   ],
   [
    "1280x720",
    "1280 × 720"
   ]
  ]
 },
 "fullscreen": {
  "label": "Borderless Fullscreen",
  "desc": "Fills the monitor with a borderless window. Alt+Enter switches it too, and is saved. This is not exclusive fullscreen; tearing and Reflex work the same as in a window. In a window, the game pauses while you drag or resize it.",
  "s": "",
  "t": "toggle",
  "d": "on",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ]
 },
 "hdr": {
  "label": "HDR",
  "desc": "Auto uses HDR if it is on in Windows for your main monitor when the game starts. If you turn it off in Windows while playing, restart the game. Brightness and paper white are on the HDR page of the game's own settings.",
  "s": "",
  "t": "choice",
  "d": "auto",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "auto",
    "Auto"
   ]
  ]
 },
 "field_of_view": {
  "label": "Field of View",
  "desc": "How much of the world you see while you play. 1 is the game's own view; 1.2 shows 20% more from side to side and from top to bottom. It also applies while you aim, so above 1 scopes magnify less. Cutscenes and other scripted cameras keep their own view.",
  "s": "",
  "t": "slider",
  "min": 0.8,
  "max": 1.5,
  "step": 0.05,
  "d": "1",
  "u": "×",
  "c": "A wider view draws more of the world, which takes more CPU and GPU time."
 },
 "frame_rate_cap": {
  "label": "FPS Limit",
  "desc": "Limits the frame rate, not counting generated frames. The game was made for 30 and 60 FPS. 30 and 40 are for a PC that can't hold 60: a lower rate that it holds looks smoother than one that varies. 90 and 120 are experimental: some game logic runs faster. There is no V-Sync: without variable refresh, pick a limit that divides the refresh rate of your screen, such as 40 at 120 Hz. The game may speed up for a moment after you lower the limit.",
  "s": "",
  "t": "choice",
  "d": "60",
  "o": [
   [
    "30",
    "30"
   ],
   [
    "40",
    "40"
   ],
   [
    "60",
    "60"
   ],
   [
    "90",
    "90"
   ],
   [
    "120",
    "120"
   ]
  ]
 },
 "menu_120_fps": {
  "label": "120 FPS in Menus",
  "desc": "Runs the pause menu and the map at up to 120 FPS, whatever the FPS Limit is, so that they move more smoothly. The game stands still behind them, so its speed doesn't change.",
  "s": "",
  "t": "toggle",
  "d": "on",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ],
  "c": "The GPU works more while one of them is open."
 },
 "reflex": {
  "label": "NVIDIA Reflex",
  "desc": "On makes the game answer your input sooner, but lowers the frame rate. Boost also keeps GPU clocks up. Off is the default. DLSS Frame Generation needs Reflex, so Off then works as On.",
  "s": "",
  "t": "choice",
  "d": "off",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ],
   [
    "boost",
    "Boost"
   ]
  ],
  "c": "Needs an NVIDIA GPU."
 },
 "upscaler": {
  "label": "Upscaler",
  "desc": "Which upscaler to use. Auto picks DLSS if your GPU supports it, otherwise FSR.",
  "s": "",
  "t": "choice",
  "d": "auto",
  "o": [
   [
    "auto",
    "Auto"
   ],
   [
    "dlss",
    "DLSS"
   ],
   [
    "fsr",
    "FSR"
   ]
  ]
 },
 "upscaler_quality": {
  "label": "Upscaling Quality",
  "desc": "The resolution the game renders at before upscaling. Native renders at full resolution and uses the upscaler only for anti-aliasing. With DLSS Ray Reconstruction, Ultra Quality renders at the same resolution as Quality.",
  "s": "",
  "t": "choice",
  "d": "quality",
  "o": [
   [
    "native",
    "Native"
   ],
   [
    "ultra_quality",
    "Ultra Quality"
   ],
   [
    "quality",
    "Quality"
   ],
   [
    "balanced",
    "Balanced"
   ],
   [
    "performance",
    "Performance"
   ],
   [
    "ultra_performance",
    "Ultra Performance"
   ]
  ]
 },
 "dlss_model": {
  "label": "DLSS Preset",
  "desc": "Which DLSS model to use. Default runs K at Native to Balanced, M at Performance and L at Ultra Performance. A preset forced in the NVIDIA app overrides this one. Not used by FSR or DLSS Ray Reconstruction.",
  "s": "",
  "t": "choice",
  "d": "default",
  "o": [
   [
    "default",
    "Default"
   ],
   [
    "k",
    "K"
   ],
   [
    "l",
    "L"
   ],
   [
    "m",
    "M"
   ]
  ],
  "n": [
   "upscaler",
   [
    "auto",
    "dlss"
   ],
   "Needs DLSS as the upscaler."
  ]
 },
 "fsr_version": {
  "label": "FSR Version",
  "desc": "Which version of FSR to use. Auto uses FSR 3 on Radeon RX 6000 cards, where FSR 4 is slow, and the newest version your GPU supports on others. If your GPU can't run the one you pick, the newest one it supports runs. Not used by DLSS.",
  "s": "",
  "t": "choice",
  "d": "auto",
  "o": [
   [
    "auto",
    "Auto"
   ],
   [
    "4",
    "FSR 4"
   ],
   [
    "3",
    "FSR 3"
   ]
  ],
  "n": [
   "upscaler",
   [
    "auto",
    "fsr"
   ],
   "Needs FSR as the upscaler."
  ]
 },
 "sharpening": {
  "label": "Sharpening",
  "desc": "Sharpens the image after upscaling. Uses RCAS with FSR and NVIDIA Image Scaling with DLSS, or another filter with DLSS while Faster Post-Processing is on.",
  "s": "",
  "t": "slider",
  "min": 0,
  "max": 1,
  "step": 0.05,
  "d": "off"
 },
 "dlss_ray_reconstruction": {
  "label": "Ray Reconstruction",
  "desc": "Replaces DLSS upscaling and the denoiser of reflections on solid surfaces with one AI model. Needs DLSS as the upscaler. While it runs it turns on Full-Res Reflections and traces more reflection rays, DLSS Preset has no effect, and Ultra Quality renders at the same resolution as Quality. Glass, water, global illumination and shadows keep the regular denoisers.",
  "s": "",
  "t": "toggle",
  "d": "off",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ],
  "n": [
   "upscaler",
   [
    "auto",
    "dlss"
   ],
   "Needs DLSS as the upscaler."
  ]
 },
 "dlss_ray_reconstruction_model": {
  "label": "Ray Reconstruction Preset",
  "desc": "Which Ray Reconstruction model to use. Default lets NVIDIA choose, which is F at present. D and E are older, and lighter only on RTX 40 and 50 GPUs. D may leave trails behind smoke and sparks. A preset forced in the NVIDIA app overrides this one.",
  "s": "",
  "t": "choice",
  "d": "default",
  "o": [
   [
    "default",
    "Default"
   ],
   [
    "d",
    "D"
   ],
   [
    "e",
    "E"
   ],
   [
    "f",
    "F"
   ]
  ],
  "n": [
   "dlss_ray_reconstruction",
   [
    "on"
   ],
   "Needs Ray Reconstruction."
  ]
 },
 "frame_generation": {
  "label": "Frame Generation",
  "desc": "Adds generated frames between rendered ones for smoother motion. DLSS makes up to 4× and keeps Reflex on; FSR makes 2×. The screen may go black for a moment when you turn it on or off. FSR on an NVIDIA GPU is made for 60 FPS or more before generation: below that, generated frames can show clear errors. Menus, loading screens and videos are not affected.",
  "s": "",
  "t": "choice",
  "d": "off",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "2x",
    "2×"
   ],
   [
    "3x",
    "3×"
   ],
   [
    "4x",
    "4×"
   ]
  ]
 },
 "frame_generator": {
  "label": "Frame Generation Type",
  "desc": "What makes the generated frames, with either upscaler. Auto picks DLSS if your GPU supports it, otherwise FSR. The screen may go black for a moment when you change it while Frame Generation is on.",
  "s": "",
  "t": "choice",
  "d": "auto",
  "o": [
   [
    "auto",
    "Auto"
   ],
   [
    "dlss",
    "DLSS"
   ],
   [
    "fsr",
    "FSR"
   ]
  ],
  "n": [
   "frame_generation",
   [
    "2x",
    "3x",
    "4x"
   ],
   "Needs Frame Generation."
  ]
 },
 "@mfg_unlocker": {
  "label": "MFG Unlocker (RTX 20/30/40)",
  "d": "off",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ],
  "t": "toggle",
  "desc": "Lets RTX 20, 30 and 40 cards use DLSS Frame Generation, and more generated frames on RTX 40. Then turn on Frame Generation, with its type at Auto or DLSS. A mod by dashdogy, not by NVIDIA. It may show a menu of its own the first time. Turn it off if the game stops starting.",
  "s": "@"
 },
 "bvh_quality": {
  "label": "RT Object Detail",
  "desc": "How much of the world ray tracing can see in reflections, shadows and global illumination. From Low to High it reaches farther and includes smaller objects. Ultra keeps High's distances, but more animated objects, and moving trees from farther away. PS5 Pro uses Ultra.",
  "s": "picture",
  "t": "choice",
  "d": "high",
  "o": [
   [
    "low",
    "Low"
   ],
   [
    "medium",
    "Medium"
   ],
   [
    "high",
    "High"
   ],
   [
    "ultra",
    "Ultra"
   ]
  ],
  "c": "GPU and CPU time, most in busy places."
 },
 "rt_directional_shadows": {
  "label": "RT Sun Shadows",
  "desc": "Ray-traced sun shadows at every distance, as on PS5 Pro. Hair, water, fog and see-through surfaces keep regular shadow maps.",
  "s": "picture",
  "t": "toggle",
  "d": "off",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ],
  "c": "GPU time for the shadow rays and for smoothing them."
 },
 "rt_dynamic_shadows": {
  "label": "RT Lamp Shadows",
  "desc": "Adds ray-traced shadows to some lamps. Soft RT Lamp Shadows needs it. Off also stops the short rays that refine sun shadows while RT Sun Shadows is off.",
  "s": "picture",
  "t": "toggle",
  "d": "on",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ]
 },
 "rt_local_shadows": {
  "label": "Soft RT Lamp Shadows",
  "desc": "Soft ray-traced shadows from lamps and other local lights, as on PS5 Pro. Cut-out textures such as leaves and fences cast them; colored glass does not. Needs RT Lamp Shadows.",
  "s": "picture",
  "t": "toggle",
  "d": "off",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ],
  "n": [
   "rt_dynamic_shadows",
   [
    "on"
   ],
   "Needs RT Lamp Shadows."
  ],
  "c": "GPU time for each light."
 },
 "rt_lod_light_shadows": {
  "label": "RT Distant Lamp Shadows",
  "desc": "Distant lights such as street lamps cast ray-traced shadows, traced at half resolution. Off, they shine through what stands in their way, and only places close to walls and objects are darker.",
  "s": "picture",
  "t": "toggle",
  "d": "off",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ]
 },
 "ray_traced_reflection_shadows": {
  "label": "RT Shadows in Reflections",
  "desc": "Ray-traces sun shadows in windows and other very smooth surfaces. Off, reflected plants can flicker and shadows can shift when you turn the camera. Does nothing with Global Illumination at Low.",
  "s": "picture",
  "t": "toggle",
  "d": "on",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ],
  "n": [
   "global_illumination_quality",
   [
    "medium",
    "high",
    "ultra"
   ],
   "Needs Global Illumination at Medium or higher."
  ]
 },
 "directional_shadow_quality": {
  "label": "Sun Shadow Resolution",
  "desc": "Resolution of the sun's shadow maps, sharpest last. The console presets use 2048 for Series X, and less for Series S and PS5 Pro. With RT Sun Shadows on it matters only for water, fog, see-through surfaces, reflections and bounced light.",
  "s": "picture",
  "t": "choice",
  "d": "high",
  "o": [
   [
    "medium",
    "1280"
   ],
   [
    "low",
    "1536"
   ],
   [
    "high",
    "2048"
   ],
   [
    "ultra",
    "4096"
   ]
  ]
 },
 "shadow_soft_shadows": {
  "label": "Soft Shadows",
  "desc": "How soft the edges of sun shadows get. Each level lets the shadows of taller things, such as trees and buildings, get softer. Ultra goes past the original game: the tallest things have softer shadows, and all have much less grain. With RT Sun Shadows on it matters only for hair, water and the shadows of glass and particles.",
  "s": "picture",
  "t": "choice",
  "d": "high",
  "o": [
   [
    "low",
    "Low"
   ],
   [
    "medium",
    "Medium"
   ],
   [
    "high",
    "High"
   ],
   [
    "ultra",
    "Ultra"
   ]
  ],
  "c": "GPU time only. Ultra costs the most, more so with Sun Shadow Resolution at 4096."
 },
 "directional_screen_space_shadow_quality": {
  "label": "Contact Shadows",
  "desc": "Length of the small shadows that the sun casts on people, and on anything under cover, from what is close by, such as a person's own clothes. 0 is the original length, not off. Higher values change nothing farther away than about 12 m.",
  "s": "picture",
  "t": "slider",
  "min": 0,
  "max": 1,
  "step": 0.05,
  "d": "0"
 },
 "local_shadow_quality": {
  "label": "Local Light Shadows",
  "desc": "Shadows from lamps and other local lights. Low has lower resolution, simpler shadows of people, and 12 shadowed lights at once instead of 16. Ultra doubles the resolution and draws most lamp shadows up to 50% farther away.",
  "s": "picture",
  "t": "choice",
  "d": "high",
  "o": [
   [
    "low",
    "Low"
   ],
   [
    "high",
    "High"
   ],
   [
    "ultra",
    "Ultra"
   ]
  ]
 },
 "shadow_grass_shadows": {
  "label": "Grass Shadows",
  "desc": "Grass casts sun shadows. Little effect with RT Sun Shadows on.",
  "s": "picture",
  "t": "choice",
  "d": "medium",
  "o": [
   [
    "low",
    "Off"
   ],
   [
    "medium",
    "On"
   ]
  ]
 },
 "shadow_alpha_tinted_shadows": {
  "label": "Tinted Shadows",
  "desc": "Glass casts sun shadows in its own color. Off, glass casts no sun shadow.",
  "s": "picture",
  "t": "toggle",
  "d": "on",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ]
 },
 "shadow_particle_shadows": {
  "label": "Particle Shadows",
  "desc": "Smoke and other particles cast sun shadows.",
  "s": "picture",
  "t": "toggle",
  "d": "on",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ]
 },
 "shadow_alpha_shadow_quality": {
  "label": "Transparency Shadows",
  "desc": "Resolution of sun shadows cast through glass and particles. It follows Sun Shadow Resolution. Ultra is twice as fine as High, but the same as High when Sun Shadow Resolution is 4096. Changes nothing with Tinted Shadows and Particle Shadows both off.",
  "s": "picture",
  "t": "choice",
  "d": "medium",
  "o": [
   [
    "low",
    "Low"
   ],
   [
    "medium",
    "Medium"
   ],
   [
    "high",
    "High"
   ],
   [
    "ultra",
    "Ultra"
   ]
  ]
 },
 "volumetrics_lighting_quality": {
  "label": "Cloud Shadows",
  "desc": "How sharp the shadows of clouds are, on the world and in fog. Low also uses fewer light probes for the sky.",
  "s": "picture",
  "t": "choice",
  "d": "medium",
  "o": [
   [
    "low",
    "Low"
   ],
   [
    "medium",
    "Medium"
   ],
   [
    "high",
    "High"
   ],
   [
    "ultra",
    "Ultra"
   ]
  ]
 },
 "global_illumination_quality": {
  "label": "Global Illumination",
  "desc": "Indirect light, and the quality of ray-traced reflections. With Low, detailed light reaches a quarter as far, and reflections lack some sun shadows. High improves only reflections, and matches PS5 Pro. Ultra has finer light near the camera, which no console uses.",
  "s": "picture",
  "t": "choice",
  "d": "medium",
  "o": [
   [
    "low",
    "Low"
   ],
   [
    "medium",
    "Medium"
   ],
   [
    "high",
    "High"
   ],
   [
    "ultra",
    "Ultra"
   ]
  ],
  "c": "High and Ultra: more reflection rays. Ultra: also more GPU time for the light near the camera."
 },
 "bounced_light_detail": {
  "label": "GI Resolution",
  "desc": "How finely global illumination is traced. Medium matches the consoles. High and Ultra reduce flicker and grain on small or distant shapes such as balconies. Low works out light for every other pixel, which is noisier, and is coarser only when the game renders at 4K or above.",
  "s": "picture",
  "t": "choice",
  "d": "medium",
  "o": [
   [
    "low",
    "Low"
   ],
   [
    "medium",
    "Medium"
   ],
   [
    "high",
    "High"
   ],
   [
    "ultra",
    "Ultra"
   ]
  ],
  "c": "High traces up to 4× as much as Medium, Ultra up to 16×. Heavy on GPU time, more so at high render resolutions."
 },
 "bounced_light_updates": {
  "label": "GI Update Rate",
  "desc": "Every Other Frame updates global illumination and fog in turns to save GPU time. Dark rooms may look grainier, and light reacts slightly later, more so at low frame rates. Beside the Frame is a prototype: it updates global illumination in every frame while the GPU does other work, one frame late.",
  "s": "picture",
  "t": "choice",
  "d": "every_frame",
  "o": [
   [
    "every_frame",
    "Every Frame"
   ],
   [
    "in_turns",
    "Every Other Frame"
   ],
   [
    "beside_frame",
    "Beside the Frame"
   ]
  ]
 },
 "ambient_lighting_quality": {
  "label": "Ambient Lighting",
  "desc": "The sky's light on far land, fog and water, and on nearer ground too with Global Illumination at Low. Ultra gathers it from four times as many directions, for steadier color far away, mostly at dawn and dusk. The difference is small.",
  "s": "picture",
  "t": "choice",
  "d": "medium",
  "o": [
   [
    "low",
    "Low"
   ],
   [
    "medium",
    "Medium"
   ],
   [
    "ultra",
    "Ultra"
   ]
  ],
  "c": "A little GPU time."
 },
 "particle_lighting_quality": {
  "label": "Particle Lighting",
  "desc": "How fine the light on smoke, dust and fire is. Ultra doubles the detail on small and middle-sized puffs; large ones near you already have the most. Low is coarser only when many large particles are in view.",
  "s": "picture",
  "t": "choice",
  "d": "high",
  "o": [
   [
    "low",
    "Low"
   ],
   [
    "high",
    "High"
   ],
   [
    "ultra",
    "Ultra"
   ]
  ],
  "c": "GPU time in heavy smoke."
 },
 "lighting_quality": {
  "label": "Glitter Under Lamps",
  "desc": "Sparkle that street lamps and other local lights make on glittering ground. Low turns it off. Medium has it near the lamp, Ultra as far as the lamp's light reaches. Glitter from the sun stays.",
  "s": "experimental",
  "t": "choice",
  "d": "medium",
  "o": [
   [
    "low",
    "Low"
   ],
   [
    "medium",
    "Medium"
   ],
   [
    "ultra",
    "Ultra"
   ]
  ],
  "c": "Ultra: more GPU time on glittering ground near lamps."
 },
 "timecycle_quality": {
  "label": "Lamp Range in Clubs",
  "desc": "Low shortens the reach of lamps in nightclubs and a few other interiors. Nothing changes elsewhere.",
  "s": "experimental",
  "t": "choice",
  "d": "medium",
  "o": [
   [
    "low",
    "Low"
   ],
   [
    "medium",
    "Medium"
   ]
  ]
 },
 "full_resolution_reflections": {
  "label": "Full-Res Reflections",
  "desc": "Traces reflections at full resolution instead of half. DLSS Ray Reconstruction turns this on while it runs, with more rays for solid surfaces. Not available on consoles.",
  "s": "",
  "t": "toggle",
  "d": "off",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ]
 },
 "rough_reflection_highlights": {
  "label": "Highlights in Reflections",
  "desc": "Polished floors and similar surfaces also reflect highlights and fine relief of objects outside the view, not only near-perfect mirrors. Wet ground, glass and water stay as they are. Not available on consoles.",
  "s": "picture",
  "t": "toggle",
  "d": "off",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ]
 },
 "distant_tree_reflections": {
  "label": "Better Reflected Trees",
  "desc": "Distant trees keep their trunks and have clean edges in reflections. Off, trunks can be missing and leaves look blocky.",
  "s": "picture",
  "t": "toggle",
  "d": "on",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ]
 },
 "texture_streaming_quality": {
  "label": "Reflected Texture Detail",
  "desc": "Keeps textures of buildings that reflections show sharp when they are out of view. High and Ultra only affect nearby buildings; Ultra reaches twice as far. Low also reduces the detail kept for people and vehicles.",
  "s": "picture",
  "t": "choice",
  "d": "medium",
  "o": [
   [
    "low",
    "Low"
   ],
   [
    "medium",
    "Medium"
   ],
   [
    "high",
    "High"
   ],
   [
    "ultra",
    "Ultra"
   ]
  ]
 },
 "mirror_quality": {
  "label": "Mirror Quality",
  "desc": "Sharpness of mirrors that draw the scene again. 50%, 75% and 100% of the render resolution are the most that Low, Medium and High use, for a mirror that fills the view. Ultra draws smaller mirrors at up to twice High's resolution. Higher levels also smooth hazy mirrors.",
  "s": "picture",
  "t": "choice",
  "d": "high",
  "o": [
   [
    "low",
    "Low"
   ],
   [
    "medium",
    "Medium"
   ],
   [
    "high",
    "High"
   ],
   [
    "ultra",
    "Ultra"
   ]
  ]
 },
 "alpha_transmission": {
  "label": "Glass Blur and Refraction",
  "desc": "How small glass can be on screen and still blur and bend what is behind it. Ultra keeps it 2.5× as far away as High. On Low it never does so under water, and wipers leave no streaks. Some clubs set this themselves.",
  "s": "experimental",
  "t": "choice",
  "d": "high",
  "o": [
   [
    "low",
    "Low"
   ],
   [
    "high",
    "High"
   ],
   [
    "ultra",
    "Ultra"
   ]
  ]
 },
 "ped_density": {
  "label": "Pedestrians",
  "desc": "How many people the game puts around you. Low allows about half as many. People that missions place stay. After a change, it takes a while until people have left or come back.",
  "s": "",
  "t": "choice",
  "d": "normal",
  "o": [
   [
    "low",
    "Low"
   ],
   [
    "normal",
    "Normal"
   ]
  ]
 },
 "traffic_density": {
  "label": "Traffic",
  "desc": "How many vehicles drive on the roads: fewer than the game's own at Low, more at High. Traffic that a mission turns off stays off.",
  "s": "",
  "t": "choice",
  "d": "normal",
  "o": [
   [
    "low",
    "Low"
   ],
   [
    "normal",
    "Normal"
   ],
   [
    "high",
    "High"
   ]
  ],
  "c": "High takes more CPU and GPU time on busy roads."
 },
 "raise_mission_traffic": {
  "label": "High Traffic in Missions",
  "desc": "With Traffic at High, also adds vehicles where a mission asks for fewer. Off leaves that traffic as the mission wants it. Traffic that a mission turns off stays off either way.",
  "s": "",
  "t": "toggle",
  "d": "on",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ],
  "n": [
   "traffic_density",
   [
    "high"
   ],
   "Needs Traffic at High."
  ]
 },
 "lod_scale": {
  "label": "LOD Distance",
  "desc": "How far away objects stay visible and detailed. Above 1, the distance of lights does not go up any further.",
  "s": "picture",
  "t": "slider",
  "min": 0.5,
  "max": 1.5,
  "step": 0.05,
  "d": "1",
  "u": "×",
  "c": "CPU and GPU time. The number of objects goes up quickly with distance."
 },
 "vehicle_lod_bias": {
  "label": "Vehicle LOD Distance",
  "desc": "How much farther away vehicles stay detailed. 0 adds nothing, 1 doubles the distance.",
  "s": "picture",
  "t": "slider",
  "min": 0,
  "max": 1,
  "step": 0.05,
  "d": "0"
 },
 "vehicle_hd_count": {
  "label": "High-Detail Vehicles",
  "desc": "How many vehicles can have full detail at once: the one you are in first, then those in view, then the nearest. 0 turns full detail off.",
  "s": "picture",
  "t": "slider",
  "min": 0,
  "max": 2,
  "step": 1,
  "d": "2"
 },
 "tex_lod_scale_global": {
  "label": "Texture Distance",
  "desc": "Lower values load less texture detail to save VRAM. 1 loads all that the screen can show.",
  "s": "picture",
  "t": "slider",
  "min": 0.25,
  "max": 1,
  "step": 0.05,
  "d": "1"
 },
 "texture_mip_bias": {
  "label": "Texture LOD Bias",
  "desc": "Below 0 makes textures sharper, above 0 softer. 0 matches the output resolution. Low values can cause shimmering. Acts on most color and relief textures, not on gloss and mask maps.",
  "s": "picture",
  "t": "slider",
  "min": -1,
  "max": 0.5,
  "step": 0.05,
  "d": "0"
 },
 "anisotropic_filtering": {
  "label": "Anisotropic Filtering",
  "desc": "Keeps textures sharp when seen at an angle. The game already filters most surfaces at 4×. The most detailed ground textures don't follow this setting.",
  "s": "picture",
  "t": "choice",
  "d": "off",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "8",
    "8×"
   ],
   [
    "16",
    "16×"
   ]
  ]
 },
 "terrain_quality": {
  "label": "Terrain Texture Quality",
  "desc": "How much detailed ground texture stays loaded. High keeps the ground sharper when a lot of it is in view.",
  "s": "picture",
  "t": "choice",
  "d": "medium",
  "o": [
   [
    "low",
    "Low"
   ],
   [
    "medium",
    "Medium"
   ],
   [
    "high",
    "High"
   ]
  ]
 },
 "ped_prop_max_texture_quality": {
  "label": "Loose Prop Textures",
  "desc": "How sharp textures are kept ready for props lying near you. Props in view still sharpen as needed.",
  "s": "picture",
  "t": "choice",
  "d": "ultra",
  "o": [
   [
    "low",
    "Low"
   ],
   [
    "medium",
    "Medium"
   ],
   [
    "high",
    "High"
   ],
   [
    "ultra",
    "Ultra"
   ]
  ]
 },
 "tree_quality": {
  "label": "Tree Quality",
  "desc": "How far away trees stay full models before flat images replace them. Where the game has models of a tree, 50% farther at High than at Medium and twice as far at Ultra. Low has Medium's distance, but small trees and plants may vanish there instead of turning into images, and distant plants don't sway in the wind.",
  "s": "picture",
  "t": "choice",
  "d": "medium",
  "o": [
   [
    "low",
    "Low"
   ],
   [
    "medium",
    "Medium"
   ],
   [
    "high",
    "High"
   ],
   [
    "ultra",
    "Ultra"
   ]
  ],
  "c": "GPU time in woodland."
 },
 "imposter_quality": {
  "label": "Distant Tree Images",
  "desc": "Detail of the flat images that stand in for distant trees and plants. Ultra also loads those out of view in full detail, so that they are sharp when you turn.",
  "s": "picture",
  "t": "choice",
  "d": "medium",
  "o": [
   [
    "medium",
    "Medium"
   ],
   [
    "high",
    "High"
   ],
   [
    "ultra",
    "Ultra"
   ]
  ]
 },
 "tessellation": {
  "label": "Tessellation",
  "desc": "Adds geometric detail to bumpy ground and sets how far away it shows. Low leaves little of it.",
  "s": "picture",
  "t": "choice",
  "d": "high",
  "o": [
   [
    "low",
    "Low"
   ],
   [
    "medium",
    "Medium"
   ],
   [
    "high",
    "High"
   ],
   [
    "ultra",
    "Ultra"
   ]
  ]
 },
 "deepsurface_quality": {
  "label": "Snow and Mud Tracks",
  "desc": "How far from you tracks in snow and mud are kept. Low and Medium reach half as far as High, and Low is less detailed. Ultra reaches twice as far.",
  "s": "picture",
  "t": "choice",
  "d": "high",
  "o": [
   [
    "low",
    "Low"
   ],
   [
    "medium",
    "Medium"
   ],
   [
    "high",
    "High"
   ],
   [
    "ultra",
    "Ultra"
   ]
  ]
 },
 "water_simulation_quality": {
  "label": "Water Ripples",
  "desc": "How fine the wakes and ripples close to you are.",
  "s": "picture",
  "t": "choice",
  "d": "high",
  "o": [
   [
    "low",
    "Low"
   ],
   [
    "medium",
    "Medium"
   ],
   [
    "high",
    "High"
   ],
   [
    "ultra",
    "Ultra"
   ]
  ],
  "c": "Higher levels cost much more GPU time."
 },
 "water_surface_wave_sim_quality": {
  "label": "Wake Distance",
  "desc": "How far around you people, animals and boats make waves and foam in the water.",
  "s": "picture",
  "t": "choice",
  "d": "high",
  "o": [
   [
    "low",
    "Low"
   ],
   [
    "medium",
    "Medium"
   ],
   [
    "high",
    "High"
   ],
   [
    "ultra",
    "Ultra"
   ]
  ]
 },
 "hair_quality": {
  "label": "Hair Quality",
  "desc": "How many strands hair keeps with distance and in crowds, also in its shadows. Ultra also softens hair in mirrors, with Mirror Quality at Medium or higher.",
  "s": "picture",
  "t": "choice",
  "d": "high",
  "o": [
   [
    "low",
    "Low"
   ],
   [
    "medium",
    "Medium"
   ],
   [
    "high",
    "High"
   ],
   [
    "ultra",
    "Ultra"
   ]
  ],
  "c": "GPU time when hair is on screen."
 },
 "hair_look": {
  "label": "Hair Look",
  "desc": "Sharp shows finer, clearer strands. Soft is the game's own look: thicker strands, blurred together. With FSR hair is always soft.",
  "s": "picture",
  "t": "choice",
  "d": "sharp",
  "o": [
   [
    "soft",
    "Soft"
   ],
   [
    "sharp",
    "Sharp"
   ]
  ]
 },
 "hair_simulation_quality": {
  "label": "Hair Physics",
  "desc": "How much the hair of people farther away rests on their body and clothes instead of passing through. People right next to you look the same at both levels.",
  "s": "picture",
  "t": "choice",
  "d": "high",
  "o": [
   [
    "low",
    "Low"
   ],
   [
    "high",
    "High"
   ]
  ],
  "c": "GPU time in crowds."
 },
 "damage_models": {
  "label": "Damage Models",
  "desc": "Adds small 3D models where people and objects are hit. Off affects new hits only.",
  "s": "picture",
  "t": "toggle",
  "d": "on",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ]
 },
 "decal_quality": {
  "label": "Impact Mark Distance",
  "desc": "How far away bullets and other impacts still leave marks: mostly 20 m at Low, 30 m at High and 60 m at Ultra, farther when you zoom in. Marks already made don't change.",
  "s": "picture",
  "t": "choice",
  "d": "high",
  "o": [
   [
    "low",
    "Low"
   ],
   [
    "high",
    "High"
   ],
   [
    "ultra",
    "Ultra"
   ]
  ]
 },
 "motion_blur": {
  "label": "Motion Blur",
  "desc": "Blurs the image when the camera or objects move.",
  "s": "picture",
  "t": "toggle",
  "d": "on",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ]
 },
 "motion_blur_scale": {
  "label": "Motion Blur Length",
  "desc": "How long blur trails are, up to the max length. They get shorter at higher frame rates and while Frame Generation adds frames. Needs Motion Blur. PS5 Pro uses 1.5×.",
  "s": "picture",
  "t": "slider",
  "min": 0,
  "max": 2,
  "step": 0.1,
  "d": "1",
  "n": [
   "motion_blur",
   [
    "on"
   ],
   "Needs Motion Blur."
  ]
 },
 "motion_blur_limit": {
  "label": "Motion Blur Max Length",
  "desc": "The longest a blur trail can be. Needs Motion Blur. Below 6 shows little or nothing, and trails are shorter at output resolutions below 1440p. To turn the blur off, use Motion Blur: some effects set a length of their own.",
  "s": "picture",
  "t": "slider",
  "min": 0,
  "max": 32,
  "step": 1,
  "d": "16",
  "n": [
   "motion_blur",
   [
    "on"
   ],
   "Needs Motion Blur."
  ]
 },
 "volumetrics_raymarch_quality": {
  "label": "Volumetric Fog Quality",
  "desc": "Detail of fog, clouds and light shafts. Higher levels take finer steps. Ultra also renders them at a higher resolution, which Low-Res Fog limits.",
  "s": "picture",
  "t": "choice",
  "d": "medium",
  "o": [
   [
    "low",
    "Low"
   ],
   [
    "medium",
    "Medium"
   ],
   [
    "high",
    "High"
   ],
   [
    "ultra",
    "Ultra"
   ]
  ],
  "c": "GPU time. Ultra: up to 3× the work of High in fog."
 },
 "coarse_fog": {
  "label": "Low-Res Fog",
  "desc": "Renders fog, clouds and light shafts, and the fog on glass and particles, at the resolution DLSS Quality gives them. They look softer. Changes something only at Native and Ultra Quality upscaling; with Volumetric Fog Quality at Ultra also at Quality and Balanced.",
  "s": "experimental",
  "t": "toggle",
  "d": "off",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ]
 },
 "distance_blur": {
  "label": "Distance Blur",
  "desc": "How much air and fog soften what is seen through them, mostly far away, in thick fog also near. 1 is the original look, 0 turns it off. The fog itself, depth of field and the blur of heat haze and under water stay the same.",
  "s": "picture",
  "t": "slider",
  "min": 0,
  "max": 1,
  "step": 0.05,
  "d": "1"
 },
 "heat_haze": {
  "label": "Heat Haze",
  "desc": "Shimmering air over hot ground in the distance. Shimmer from fires stays on.",
  "s": "picture",
  "t": "toggle",
  "d": "on",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ]
 },
 "mirage": {
  "label": "Road Mirage",
  "desc": "Mirror-like patches on dry roads and other ground seen at a low angle. Puddles and wet roads stay shiny.",
  "s": "picture",
  "t": "toggle",
  "d": "on",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ]
 },
 "bloom": {
  "label": "Bloom",
  "desc": "How much bright lights and surfaces glow into what is around them. 1 is the original look, 0 turns it off. Lens flares and the glare on lamps stay the same.",
  "s": "picture",
  "t": "slider",
  "min": 0,
  "max": 1,
  "step": 0.05,
  "d": "1"
 },
 "lens_flares_resolution": {
  "label": "Lens Flare Resolution",
  "desc": "Resolution of lens flares relative to the screen. Half and Full also change the shape of the flares.",
  "s": "picture",
  "t": "choice",
  "d": "quarter",
  "o": [
   [
    "quarter",
    "Quarter"
   ],
   [
    "half",
    "Half"
   ],
   [
    "full",
    "Full"
   ]
  ]
 },
 "vignette": {
  "label": "Vignette",
  "desc": "Darkens the edges of the image, most at the top and bottom. Vignettes from some temporary effects stay on.",
  "s": "picture",
  "t": "toggle",
  "d": "on",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ]
 },
 "adaptive_vignette": {
  "label": "Adaptive Vignette",
  "desc": "In some cutscenes, shops and interiors, shades the top, bottom and sides of the image by how bright they are. Nothing changes elsewhere.",
  "s": "picture",
  "t": "toggle",
  "d": "on",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ]
 },
 "colour_grading": {
  "label": "Color Grading",
  "desc": "Tints the image and shifts its white by time of day, weather and place. Tone mapping and the filters of some temporary effects stay on.",
  "s": "picture",
  "t": "toggle",
  "d": "on",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ]
 },
 "button_icons": {
  "label": "Button Icons",
  "desc": "Which buttons the game and its F11 menu show. Auto shows those of the controller you used last.",
  "s": "",
  "t": "choice",
  "d": "auto",
  "o": [
   [
    "auto",
    "Auto"
   ],
   [
    "xbox",
    "Xbox"
   ],
   [
    "playstation",
    "PlayStation"
   ]
  ]
 },
 "rumble_strength": {
  "label": "Rumble Strength",
  "desc": "How strongly a controller rumbles. 100 is the game's own strength. A DualSense on USB has haptics instead.",
  "s": "",
  "t": "slider",
  "min": 0,
  "max": 200,
  "step": 5,
  "d": "100",
  "u": "%"
 },
 "haptics_strength": {
  "label": "Haptics Strength",
  "desc": "How strong the haptics of a DualSense on USB are. At 0 it rumbles instead, as it does over Bluetooth; choose that if you don't feel the haptics.",
  "s": "",
  "t": "slider",
  "min": 0,
  "max": 200,
  "step": 5,
  "d": "100",
  "u": "%"
 },
 "speaker_volume": {
  "label": "Controller Speaker",
  "desc": "How loud a DualSense on USB plays the few sounds the game has for its speaker. At 0 they play with the rest of the game's sound, as they do without such a controller. The volume of the controller's audio device in Windows counts too.",
  "s": "",
  "t": "slider",
  "min": 0,
  "max": 200,
  "step": 5,
  "d": "100",
  "u": "%"
 },
 "trigger_resistance": {
  "label": "Trigger Resistance",
  "desc": "The triggers of a DualSense push back while you drive, aim and shoot. Other controllers don't have this.",
  "s": "controller",
  "t": "toggle",
  "d": "on",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ]
 },
 "trigger_resistance_percent": {
  "label": "Resistance Strength",
  "desc": "How hard the triggers push back in all the trigger settings below.",
  "s": "controller",
  "t": "slider",
  "min": 10,
  "max": 150,
  "step": 1,
  "d": "100",
  "u": "%",
  "n": [
   "trigger_resistance",
   [
    "on"
   ],
   "Needs Trigger Resistance."
  ]
 },
 "trigger_vibration": {
  "label": "Trigger Vibration",
  "desc": "The triggers of a DualSense shake on rough ground and at the shots of automatic guns.",
  "s": "controller",
  "t": "toggle",
  "d": "on",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ]
 },
 "trigger_vibration_percent": {
  "label": "Vibration Strength",
  "desc": "How strongly the triggers shake in all the trigger settings below.",
  "s": "controller",
  "t": "slider",
  "min": 10,
  "max": 100,
  "step": 1,
  "d": "100",
  "u": "%",
  "n": [
   "trigger_vibration",
   [
    "on"
   ],
   "Needs Trigger Vibration."
  ]
 },
 "accelerator_resistance": {
  "label": "Accelerator Resistance",
  "desc": "How hard the accelerator pushes back. 0 is off.",
  "s": "controller",
  "t": "slider",
  "min": 0,
  "max": 255,
  "step": 1,
  "d": "20",
  "n": [
   "trigger_resistance",
   [
    "on"
   ],
   "Needs Trigger Resistance."
  ]
 },
 "brake_resistance": {
  "label": "Brake Resistance",
  "desc": "How hard the brake pushes back. 0 is off.",
  "s": "controller",
  "t": "slider",
  "min": 0,
  "max": 255,
  "step": 1,
  "d": "5",
  "n": [
   "trigger_resistance",
   [
    "on"
   ],
   "Needs Trigger Resistance."
  ]
 },
 "road_ripple": {
  "label": "Rough Ground Vibration",
  "desc": "How much the pedal you press trembles on bumps. 0 is off.",
  "s": "controller",
  "t": "slider",
  "min": 0,
  "max": 255,
  "step": 1,
  "d": "25",
  "n": [
   "trigger_vibration",
   [
    "on"
   ],
   "Needs Trigger Vibration."
  ]
 },
 "accelerator_stop": {
  "label": "Firm Point",
  "desc": "The accelerator gets harder to pull from a point on. A firmer pull goes on to full throttle.",
  "s": "controller",
  "t": "toggle",
  "d": "on",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ],
  "n": [
   "trigger_resistance",
   [
    "on"
   ],
   "Needs Trigger Resistance."
  ]
 },
 "accelerator_stop_position": {
  "label": "Firm Point Position",
  "desc": "How far you pull the accelerator before it gets hard.",
  "s": "controller",
  "t": "slider",
  "min": 30,
  "max": 90,
  "step": 1,
  "d": "55",
  "u": "%",
  "n": [
   "accelerator_stop",
   [
    "on"
   ],
   "Needs Firm Point."
  ]
 },
 "accelerator_stop_resistance": {
  "label": "Firm Point Resistance",
  "desc": "How hard the accelerator pushes back from the firm point on.",
  "s": "controller",
  "t": "slider",
  "min": 0,
  "max": 255,
  "step": 1,
  "d": "200",
  "n": [
   "accelerator_stop",
   [
    "on"
   ],
   "Needs Firm Point."
  ]
 },
 "accelerator_speed_hold": {
  "label": "Speed Limiter",
  "desc": "While you hold the accelerator at the firm point, the car keeps to the speed of the road you are on. Pull past the point to go faster. It never brakes for you, and off the roads it does nothing. Needs the firm point.",
  "s": "controller",
  "t": "toggle",
  "d": "on",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ],
  "n": [
   "accelerator_stop",
   [
    "on"
   ],
   "Needs Firm Point."
  ]
 },
 "accelerator_push_through_position": {
  "label": "Limiter Push-Through Point",
  "desc": "How far you pull the accelerator to go past the speed limiter to full throttle. It always stays a little above the firm point.",
  "s": "controller",
  "t": "slider",
  "min": 40,
  "max": 95,
  "step": 1,
  "d": "70",
  "u": "%",
  "n": [
   "accelerator_speed_hold",
   [
    "on"
   ],
   "Needs Speed Limiter."
  ]
 },
 "aim_resistance": {
  "label": "Aiming Resistance",
  "desc": "How hard the trigger that aims pushes back. 0 is off.",
  "s": "controller",
  "t": "slider",
  "min": 0,
  "max": 255,
  "step": 1,
  "d": "30",
  "n": [
   "trigger_resistance",
   [
    "on"
   ],
   "Needs Trigger Resistance."
  ]
 },
 "fire_resistance": {
  "label": "Firing Resistance",
  "desc": "How hard the trigger that fires pushes back before a shot. 0 is off.",
  "s": "controller",
  "t": "slider",
  "min": 0,
  "max": 255,
  "step": 1,
  "d": "60",
  "n": [
   "trigger_resistance",
   [
    "on"
   ],
   "Needs Trigger Resistance."
  ]
 },
 "shotgun_resistance": {
  "label": "Shotgun Resistance",
  "desc": "The same for shotguns.",
  "s": "controller",
  "t": "slider",
  "min": 0,
  "max": 255,
  "step": 1,
  "d": "255",
  "n": [
   "trigger_resistance",
   [
    "on"
   ],
   "Needs Trigger Resistance."
  ]
 },
 "automatic_shot_feel": {
  "label": "Automatic Gun Feel",
  "desc": "What each shot of an automatic gun does to the trigger: it kicks, or lets go for a moment.",
  "s": "controller",
  "t": "choice",
  "d": "kick",
  "o": [
   [
    "kick",
    "Kick"
   ],
   [
    "let_go",
    "Let Go"
   ]
  ],
  "n": [
   "trigger_vibration",
   [
    "on"
   ],
   "Needs Trigger Vibration."
  ]
 },
 "automatic_shot_strength": {
  "label": "Automatic Gun Kick",
  "desc": "How strong that kick is.",
  "s": "controller",
  "t": "slider",
  "min": 0,
  "max": 255,
  "step": 1,
  "d": "255",
  "n": [
   "automatic_shot_feel",
   [
    "kick"
   ],
   "Needs Automatic Gun Feel at Kick."
  ]
 },
 "overlay": {
  "label": "Show Overlay",
  "desc": "Shows the performance overlay while you play. F10 does the same.",
  "s": "",
  "t": "toggle",
  "d": "off",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ]
 },
 "overlay_preset": {
  "label": "Overlay Preset",
  "desc": "How much the overlay shows. Minimal: FPS and frame time. Compact: the main numbers on one line. Graphs: a frame time graph, frame statistics, latency, resolution and upscaler. Full: everything.",
  "s": "",
  "t": "choice",
  "d": "full",
  "o": [
   [
    "minimal",
    "Minimal"
   ],
   [
    "compact",
    "Compact"
   ],
   [
    "graphs",
    "Graphs"
   ],
   [
    "full",
    "Full"
   ]
  ]
 },
 "overlay_position": {
  "label": "Overlay Position",
  "desc": "Which corner the overlay is in. In the game you can also drag it anywhere while the F11 menu is open.",
  "s": "",
  "t": "choice",
  "d": "top_left",
  "o": [
   [
    "top_left",
    "Top Left"
   ],
   [
    "top_right",
    "Top Right"
   ]
  ]
 },
 "overlay_scale": {
  "label": "Overlay Scale",
  "desc": "Size of the performance overlay, on top of Windows display scaling.",
  "s": "",
  "t": "slider",
  "min": 0.75,
  "max": 1.5,
  "step": 0.05,
  "d": "1",
  "u": "×"
 },
 "overlay_menu_scale": {
  "label": "F11 Menu Scale",
  "desc": "Size of the F11 menu, on top of Windows display scaling. Raise it if you play from a distance.",
  "s": "",
  "t": "slider",
  "min": 0.75,
  "max": 2,
  "step": 0.05,
  "d": "1",
  "u": "×"
 },
 "overlay_opacity": {
  "label": "Panel Opacity",
  "desc": "How solid the overlay and the F11 menu look.",
  "s": "",
  "t": "slider",
  "min": 40,
  "max": 100,
  "step": 5,
  "d": "100",
  "u": "%"
 },
 "overlay_blur": {
  "label": "Background Blur",
  "desc": "Blurs the game behind the overlay, and the whole screen while the F11 menu is open. Costs a little GPU time for the blurred area.",
  "s": "",
  "t": "toggle",
  "d": "on",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ]
 },
 "overlay_key_menu": {
  "label": "Toggle Settings Menu",
  "desc": "The key that opens the settings menu in the game. RB+Up on a gamepad keeps working.",
  "s": "",
  "t": "key",
  "d": "F11 | RB+Up",
  "o": [
   [
    "F1",
    "F1"
   ],
   [
    "F2",
    "F2"
   ],
   [
    "F3",
    "F3"
   ],
   [
    "F4",
    "F4"
   ],
   [
    "F5",
    "F5"
   ],
   [
    "F6",
    "F6"
   ],
   [
    "F7",
    "F7"
   ],
   [
    "F8",
    "F8"
   ],
   [
    "F9",
    "F9"
   ],
   [
    "F10",
    "F10"
   ],
   [
    "F11",
    "F11"
   ],
   [
    "F12",
    "F12"
   ],
   [
    "Shift+F1",
    "Shift + F1"
   ],
   [
    "Shift+F2",
    "Shift + F2"
   ],
   [
    "Shift+F3",
    "Shift + F3"
   ],
   [
    "Shift+F4",
    "Shift + F4"
   ],
   [
    "Shift+F5",
    "Shift + F5"
   ],
   [
    "Shift+F6",
    "Shift + F6"
   ],
   [
    "Shift+F7",
    "Shift + F7"
   ],
   [
    "Shift+F8",
    "Shift + F8"
   ],
   [
    "Shift+F9",
    "Shift + F9"
   ],
   [
    "Shift+F10",
    "Shift + F10"
   ],
   [
    "Shift+F11",
    "Shift + F11"
   ],
   [
    "Shift+F12",
    "Shift + F12"
   ]
  ]
 },
 "overlay_key_overlay": {
  "label": "Toggle Overlay",
  "desc": "The key that shows or hides the performance overlay. Gamepad shortcuts are set in the F11 menu.",
  "s": "",
  "t": "key",
  "d": "F10 | None",
  "o": [
   [
    "F1",
    "F1"
   ],
   [
    "F2",
    "F2"
   ],
   [
    "F3",
    "F3"
   ],
   [
    "F4",
    "F4"
   ],
   [
    "F5",
    "F5"
   ],
   [
    "F6",
    "F6"
   ],
   [
    "F7",
    "F7"
   ],
   [
    "F8",
    "F8"
   ],
   [
    "F9",
    "F9"
   ],
   [
    "F10",
    "F10"
   ],
   [
    "F11",
    "F11"
   ],
   [
    "F12",
    "F12"
   ],
   [
    "Shift+F1",
    "Shift + F1"
   ],
   [
    "Shift+F2",
    "Shift + F2"
   ],
   [
    "Shift+F3",
    "Shift + F3"
   ],
   [
    "Shift+F4",
    "Shift + F4"
   ],
   [
    "Shift+F5",
    "Shift + F5"
   ],
   [
    "Shift+F6",
    "Shift + F6"
   ],
   [
    "Shift+F7",
    "Shift + F7"
   ],
   [
    "Shift+F8",
    "Shift + F8"
   ],
   [
    "Shift+F9",
    "Shift + F9"
   ],
   [
    "Shift+F10",
    "Shift + F10"
   ],
   [
    "Shift+F11",
    "Shift + F11"
   ],
   [
    "Shift+F12",
    "Shift + F12"
   ]
  ]
 },
 "overlay_key_preset": {
  "label": "Cycle Overlay Preset",
  "desc": "The key that switches what the overlay shows. Gamepad shortcuts are set in the F11 menu.",
  "s": "",
  "t": "key",
  "d": "Shift+F10 | None",
  "o": [
   [
    "F1",
    "F1"
   ],
   [
    "F2",
    "F2"
   ],
   [
    "F3",
    "F3"
   ],
   [
    "F4",
    "F4"
   ],
   [
    "F5",
    "F5"
   ],
   [
    "F6",
    "F6"
   ],
   [
    "F7",
    "F7"
   ],
   [
    "F8",
    "F8"
   ],
   [
    "F9",
    "F9"
   ],
   [
    "F10",
    "F10"
   ],
   [
    "F11",
    "F11"
   ],
   [
    "F12",
    "F12"
   ],
   [
    "Shift+F1",
    "Shift + F1"
   ],
   [
    "Shift+F2",
    "Shift + F2"
   ],
   [
    "Shift+F3",
    "Shift + F3"
   ],
   [
    "Shift+F4",
    "Shift + F4"
   ],
   [
    "Shift+F5",
    "Shift + F5"
   ],
   [
    "Shift+F6",
    "Shift + F6"
   ],
   [
    "Shift+F7",
    "Shift + F7"
   ],
   [
    "Shift+F8",
    "Shift + F8"
   ],
   [
    "Shift+F9",
    "Shift + F9"
   ],
   [
    "Shift+F10",
    "Shift + F10"
   ],
   [
    "Shift+F11",
    "Shift + F11"
   ],
   [
    "Shift+F12",
    "Shift + F12"
   ]
  ]
 },
 "overlay_pad_hold": {
  "label": "Hold Gamepad Shortcuts",
  "desc": "Gamepad shortcuts need to be held for half a second, so you don't trigger them by accident while playing.",
  "s": "",
  "t": "toggle",
  "d": "off",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ]
 },
 "overlay_accent_frames": {
  "label": "Frames Color",
  "desc": "Color used for this in the overlay and in the F11 menu's tabs. Good, warning and bad colors do not change.",
  "s": "",
  "t": "choice",
  "d": "cyan",
  "o": [
   [
    "cyan",
    "Cyan"
   ],
   [
    "teal",
    "Teal"
   ],
   [
    "indigo",
    "Indigo"
   ],
   [
    "violet",
    "Violet"
   ],
   [
    "pink",
    "Pink"
   ],
   [
    "coral",
    "Coral"
   ],
   [
    "blue",
    "Blue"
   ],
   [
    "fuchsia",
    "Fuchsia"
   ],
   [
    "sand",
    "Sand"
   ],
   [
    "grey",
    "Gray"
   ]
  ]
 },
 "overlay_accent_cpu": {
  "label": "CPU Color",
  "desc": "Color used for this in the overlay and in the F11 menu's tabs. Good, warning and bad colors do not change.",
  "s": "",
  "t": "choice",
  "d": "indigo",
  "o": [
   [
    "cyan",
    "Cyan"
   ],
   [
    "teal",
    "Teal"
   ],
   [
    "indigo",
    "Indigo"
   ],
   [
    "violet",
    "Violet"
   ],
   [
    "pink",
    "Pink"
   ],
   [
    "coral",
    "Coral"
   ],
   [
    "blue",
    "Blue"
   ],
   [
    "fuchsia",
    "Fuchsia"
   ],
   [
    "sand",
    "Sand"
   ],
   [
    "grey",
    "Gray"
   ]
  ]
 },
 "overlay_accent_gpu": {
  "label": "GPU Color",
  "desc": "Color used for this in the overlay and in the F11 menu's tabs. Good, warning and bad colors do not change.",
  "s": "",
  "t": "choice",
  "d": "violet",
  "o": [
   [
    "cyan",
    "Cyan"
   ],
   [
    "teal",
    "Teal"
   ],
   [
    "indigo",
    "Indigo"
   ],
   [
    "violet",
    "Violet"
   ],
   [
    "pink",
    "Pink"
   ],
   [
    "coral",
    "Coral"
   ],
   [
    "blue",
    "Blue"
   ],
   [
    "fuchsia",
    "Fuchsia"
   ],
   [
    "sand",
    "Sand"
   ],
   [
    "grey",
    "Gray"
   ]
  ]
 },
 "overlay_accent_memory": {
  "label": "RAM Color",
  "desc": "Color used for this in the overlay and in the F11 menu's tabs. Good, warning and bad colors do not change.",
  "s": "",
  "t": "choice",
  "d": "pink",
  "o": [
   [
    "cyan",
    "Cyan"
   ],
   [
    "teal",
    "Teal"
   ],
   [
    "indigo",
    "Indigo"
   ],
   [
    "violet",
    "Violet"
   ],
   [
    "pink",
    "Pink"
   ],
   [
    "coral",
    "Coral"
   ],
   [
    "blue",
    "Blue"
   ],
   [
    "fuchsia",
    "Fuchsia"
   ],
   [
    "sand",
    "Sand"
   ],
   [
    "grey",
    "Gray"
   ]
  ]
 },
 "overlay_accent_video_memory": {
  "label": "VRAM Color",
  "desc": "Color used for this in the overlay and in the F11 menu's tabs. Good, warning and bad colors do not change.",
  "s": "",
  "t": "choice",
  "d": "teal",
  "o": [
   [
    "cyan",
    "Cyan"
   ],
   [
    "teal",
    "Teal"
   ],
   [
    "indigo",
    "Indigo"
   ],
   [
    "violet",
    "Violet"
   ],
   [
    "pink",
    "Pink"
   ],
   [
    "coral",
    "Coral"
   ],
   [
    "blue",
    "Blue"
   ],
   [
    "fuchsia",
    "Fuchsia"
   ],
   [
    "sand",
    "Sand"
   ],
   [
    "grey",
    "Gray"
   ]
  ]
 },
 "overlay_accent_runtime": {
  "label": "Runtime Color",
  "desc": "Color used for this in the overlay and in the F11 menu's tabs. Good, warning and bad colors do not change.",
  "s": "",
  "t": "choice",
  "d": "grey",
  "o": [
   [
    "cyan",
    "Cyan"
   ],
   [
    "teal",
    "Teal"
   ],
   [
    "indigo",
    "Indigo"
   ],
   [
    "violet",
    "Violet"
   ],
   [
    "pink",
    "Pink"
   ],
   [
    "coral",
    "Coral"
   ],
   [
    "blue",
    "Blue"
   ],
   [
    "fuchsia",
    "Fuchsia"
   ],
   [
    "sand",
    "Sand"
   ],
   [
    "grey",
    "Gray"
   ]
  ]
 },
 "@wait_for_shaders": {
  "label": "Wait for Shaders",
  "d": "on",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ],
  "t": "toggle",
  "desc": "When the game needs a shader that isn't ready, it waits for it instead of leaving things out of the picture. You may get a short hitch, but nothing is missing.",
  "s": "@"
 },
 "@vram_cap": {
  "label": "Video Memory Limit",
  "d": "off",
  "t": "choice",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "4096",
    "4 GB"
   ],
   [
    "5120",
    "5 GB"
   ],
   [
    "6144",
    "6 GB"
   ],
   [
    "7168",
    "7 GB"
   ],
   [
    "8192",
    "8 GB"
   ],
   [
    "10240",
    "10 GB"
   ],
   [
    "12288",
    "12 GB"
   ],
   [
    "16384",
    "16 GB"
   ]
  ],
  "desc": "The most video memory cnf plans with. Off uses what Windows gives it. Try a lower limit if other programs need video memory while you play.",
  "s": "@"
 },
 "cpu_placement": {
  "label": "CPU Core Affinity",
  "desc": "Keeps the threads that make each frame on the best cores: the CCD with the larger cache on X3D CPUs, the P-cores on hybrid CPUs. Off lets the system decide.",
  "s": "",
  "t": "toggle",
  "d": "on",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ]
 },
 "subrender_workers": {
  "label": "Render Threads",
  "desc": "How many CPU threads prepare work for the GPU. The console uses five. Auto uses 5 to 8: two fewer than your CPU has cores, where it has enough, to leave room for audio and loading. E-cores don't count.",
  "s": "",
  "t": "choice",
  "d": "auto",
  "o": [
   [
    "auto",
    "Auto"
   ],
   [
    "5",
    "5"
   ],
   [
    "6",
    "6"
   ],
   [
    "7",
    "7"
   ],
   [
    "8",
    "8"
   ]
  ],
  "c": "CPU time. Too many threads for your CPU slow down audio and loading."
 },
 "vrs": {
  "label": "Coarse Shading (VRS)",
  "desc": "Shades see-through surfaces, distant scenery, trees, grass and fences at a lower rate to save GPU time. They look coarser, most of all with upscaling. No console preset uses it.",
  "s": "picture",
  "t": "toggle",
  "d": "off",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ]
 },
 "texture_cache_gb": {
  "label": "Texture Cache",
  "desc": "Keeps the textures that are slowest to unpack on your drive, so that each is unpacked only once. All of the game's come to about 16 GB. Once the cache is full, it takes no more. To empty it or make it smaller, use the System tab of the F11 menu in the game. 0 keeps nothing.",
  "s": "",
  "t": "slider",
  "min": 0,
  "max": 20,
  "step": 1,
  "d": "18",
  "u": " GB"
 },
 "zlib_cache_gb": {
  "label": "Game Data Cache",
  "desc": "Keeps other game data that is loaded again and again on your drive, such as models and most textures. There is far more of it than fits, so this cache fills up. Once it is full, it takes no more. To empty it or make it smaller, use the System tab of the F11 menu in the game. 0 keeps nothing.",
  "s": "",
  "t": "slider",
  "min": 0,
  "max": 50,
  "step": 1,
  "d": "10",
  "u": " GB"
 },
 "@no_frame_generation": {
  "label": "Disable Frame Generation",
  "d": "off",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ],
  "t": "toggle",
  "desc": "Starts the game without any Frame Generation code. The Frame Generation setting is then ignored. Use it to check whether a crash comes from there.",
  "s": "@"
 },
 "@no_texture_cache": {
  "label": "Skip Texture Cache",
  "d": "off",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ],
  "t": "toggle",
  "desc": "Starts the game without the texture cache. Its files stay on your drive.",
  "s": "@"
 },
 "@no_data_cache": {
  "label": "Skip Game Data Cache",
  "d": "off",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ],
  "t": "toggle",
  "desc": "Starts the game without the game data cache. Its files stay on your drive.",
  "s": "@"
 },
 "@streamline_log": {
  "label": "Detailed NVIDIA Log",
  "d": "off",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ],
  "t": "toggle",
  "desc": "Writes more about DLSS and Reflex to the log. Only useful for a problem report.",
  "s": "@"
 },
 "lean_shadow_masks": {
  "label": "Faster Shadow Filtering",
  "desc": "Filters sun shadows, and lamp shadows on hair, for every other pixel. Soft Shadows may look grainier. Ray-traced shadows are not affected.",
  "s": "experimental",
  "t": "toggle",
  "d": "off",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ]
 },
 "lean_post": {
  "label": "Faster Post-Processing",
  "desc": "Skips steps that change nothing or almost nothing. With DLSS, Sharpening uses a faster filter.",
  "s": "experimental",
  "t": "toggle",
  "d": "on",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ]
 },
 "simple_glass_blur": {
  "label": "Faster Glass Blur",
  "desc": "Blurs what is behind frosted glass in one pass. The glass looks clearer and blockier. Puddles are also checked less often, so splashes in new ones can start a little later.",
  "s": "experimental",
  "t": "toggle",
  "d": "off",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ]
 },
 "lean_water": {
  "label": "Faster Water",
  "desc": "Prepares waves in fewer passes, updates currents only every fourth frame while you stay in one place, and works on fog and particle light while the water is lit.",
  "s": "experimental",
  "t": "toggle",
  "d": "on",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ]
 },
 "@check_updates": {
  "label": "Check for Launcher Updates",
  "d": "on",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ],
  "desc": "Asks GitHub for a newer launcher each time the launcher opens. Nothing is installed until you click Update.",
  "t": "toggle",
  "s": "@"
 },
 "@backup_saves": {
  "label": "Back Up Saves Before Playing",
  "d": "on",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ],
  "desc": "Copies your saves each time you press Play, if they changed since the last copy. The newest 10 of each player are kept. Restore, below, puts one back. Backups you make yourself are never deleted.",
  "t": "toggle",
  "s": "@"
 },
 "@keyboard": {
  "label": "Keyboard and Mouse",
  "d": "off",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ],
  "t": "toggle",
  "desc": "Play with a keyboard and a mouse that aims like in a PC game, with the same keys as Darner. Your controller still works: use it and the game switches over. It uses TrueKeys by FiveNine, and only starts with the CNF and game version it was made for.",
  "s": "@"
 },
 "@screen": {
  "label": "Screen",
  "d": "main",
  "o": [
   [
    "main",
    "Main Display"
   ]
  ],
  "t": "choice",
  "desc": "The monitor the game opens on. Main Display is the one your system uses as its main one. If the one you picked isn't connected, the game opens on the main one. Desktop resolution and Auto HDR still go by the main one, so pick a Resolution too if this one has another size.",
  "s": "@"
 },
 "@mods": {
  "label": "Load Mods",
  "d": "off",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ],
  "t": "toggle",
  "desc": "Loads Kerosene, Menyoo and the other mods in the mods folder when the game starts. Off plays without them, and nothing is deleted. Story mode only.",
  "s": "@"
 },
 "@skip_start": {
  "label": "Skip Start Screen Button",
  "d": "off",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ],
  "desc": "The launcher presses the button on the game's start screen for you, so the game loads by itself. Without Keyboard and Mouse it needs a controller. On Windows, that has to be one that Windows knows as XInput, as most are.",
  "s": "@",
  "t": "toggle"
 },
 "@skip_intro": {
  "label": "Skip Intro Video",
  "d": "off",
  "o": [
   [
    "off",
    "Off"
   ],
   [
    "on",
    "On"
   ]
  ],
  "t": "toggle",
  "desc": "Leaves out the video before the start screen. The launcher does this while the game starts; no game file is changed.",
  "s": "@"
 }
};
const PAGES = [
 [
  "display",
  "Display",
  [
   [
    "Screen",
    [
     "@screen",
     "resolution",
     "fullscreen",
     "hdr",
     "field_of_view"
    ],
    "Picture"
   ],
   [
    "Frame Rate",
    [
     "frame_rate_cap",
     "menu_120_fps",
     "reflex"
    ],
    "Picture"
   ],
   [
    "Upscaling",
    [
     "upscaler",
     "upscaler_quality",
     "dlss_model",
     "fsr_version",
     "sharpening"
    ],
    "Picture"
   ],
   [
    "Ray Reconstruction",
    [
     "dlss_ray_reconstruction",
     "dlss_ray_reconstruction_model"
    ],
    "Picture"
   ],
   [
    "Frame Generation",
    [
     "frame_generation",
     "frame_generator",
     "@mfg_unlocker"
    ],
    "Picture"
   ],
   [
    "Performance Overlay",
    [
     "overlay",
     "overlay_preset",
     "overlay_position",
     "overlay_scale"
    ],
    "Overlay"
   ],
   [
    "Overlay and F11 Menu",
    [
     "overlay_menu_scale",
     "overlay_opacity",
     "overlay_blur"
    ],
    "Overlay"
   ],
   [
    "Shortcuts",
    [
     "overlay_key_menu",
     "overlay_key_overlay",
     "overlay_key_preset",
     "overlay_pad_hold"
    ],
    "Overlay"
   ],
   [
    "Colors",
    [
     "overlay_accent_frames",
     "overlay_accent_cpu",
     "overlay_accent_gpu",
     "overlay_accent_memory",
     "overlay_accent_video_memory",
     "overlay_accent_runtime"
    ],
    "Overlay"
   ]
  ]
 ],
 [
  "graphics",
  "Graphics",
  [
   [
    "Ray Tracing",
    [
     "bvh_quality",
     "rt_directional_shadows",
     "rt_dynamic_shadows",
     "rt_local_shadows",
     "rt_lod_light_shadows",
     "ray_traced_reflection_shadows"
    ],
    "Lighting"
   ],
   [
    "Shadows",
    [
     "directional_shadow_quality",
     "shadow_soft_shadows",
     "directional_screen_space_shadow_quality",
     "local_shadow_quality",
     "shadow_grass_shadows",
     "shadow_alpha_tinted_shadows",
     "shadow_particle_shadows",
     "shadow_alpha_shadow_quality",
     "volumetrics_lighting_quality"
    ],
    "Lighting"
   ],
   [
    "Global Illumination",
    [
     "global_illumination_quality",
     "bounced_light_detail",
     "bounced_light_updates"
    ],
    "Lighting"
   ],
   [
    "Other Lighting",
    [
     "ambient_lighting_quality",
     "particle_lighting_quality",
     "lighting_quality",
     "timecycle_quality"
    ],
    "Lighting"
   ],
   [
    "Reflections and Glass",
    [
     "full_resolution_reflections",
     "rough_reflection_highlights",
     "distant_tree_reflections",
     "texture_streaming_quality",
     "mirror_quality",
     "alpha_transmission"
    ],
    "Lighting"
   ],
   [
    "People and Traffic",
    [
     "ped_density",
     "traffic_density",
     "raise_mission_traffic"
    ],
    "World"
   ],
   [
    "Draw Distance",
    [
     "lod_scale",
     "vehicle_lod_bias",
     "vehicle_hd_count"
    ],
    "World"
   ],
   [
    "Textures",
    [
     "tex_lod_scale_global",
     "texture_mip_bias",
     "anisotropic_filtering",
     "terrain_quality",
     "ped_prop_max_texture_quality"
    ],
    "World"
   ],
   [
    "Trees and Ground",
    [
     "tree_quality",
     "imposter_quality",
     "tessellation",
     "deepsurface_quality"
    ],
    "World"
   ],
   [
    "Water",
    [
     "water_simulation_quality",
     "water_surface_wave_sim_quality"
    ],
    "World"
   ],
   [
    "Hair",
    [
     "hair_quality",
     "hair_look",
     "hair_simulation_quality"
    ],
    "World"
   ],
   [
    "Damage",
    [
     "damage_models",
     "decal_quality"
    ],
    "World"
   ],
   [
    "Motion Blur",
    [
     "motion_blur",
     "motion_blur_scale",
     "motion_blur_limit"
    ],
    "Effects"
   ],
   [
    "Fog and Haze",
    [
     "volumetrics_raymarch_quality",
     "coarse_fog",
     "distance_blur",
     "heat_haze",
     "mirage"
    ],
    "Effects"
   ],
   [
    "Lens and Color",
    [
     "bloom",
     "lens_flares_resolution",
     "vignette",
     "adaptive_vignette",
     "colour_grading"
    ],
    "Effects"
   ]
  ]
 ],
 [
  "controls",
  "Controls",
  [
   [
    "General",
    [
     "button_icons",
     "rumble_strength",
     "haptics_strength",
     "speaker_volume"
    ],
    "Controller"
   ],
   [
    "DualSense Triggers",
    [
     "trigger_resistance",
     "trigger_resistance_percent",
     "trigger_vibration",
     "trigger_vibration_percent"
    ],
    "Controller"
   ],
   [
    "Driving Triggers",
    [
     "accelerator_resistance",
     "brake_resistance",
     "road_ripple"
    ],
    "Controller"
   ],
   [
    "Accelerator Firm Point",
    [
     "accelerator_stop",
     "accelerator_stop_position",
     "accelerator_stop_resistance",
     "accelerator_speed_hold",
     "accelerator_push_through_position"
    ],
    "Controller"
   ],
   [
    "Shooting Triggers",
    [
     "aim_resistance",
     "fire_resistance",
     "shotgun_resistance",
     "automatic_shot_feel",
     "automatic_shot_strength"
    ],
    "Controller"
   ],
   [
    "On or Off",
    [
     "@keyboard"
    ],
    "Keyboard and Mouse"
   ]
  ]
 ],
 [
  "mods",
  "Mods",
  [
   [
    "Mods",
    [
     "@mods"
    ]
   ]
  ]
 ],
 [
  "advanced",
  "Advanced",
  [
   [
    "Performance",
    [
     "@wait_for_shaders",
     "@vram_cap",
     "cpu_placement",
     "subrender_workers",
     "vrs"
    ],
    "Advanced"
   ],
   [
    "Cache Sizes",
    [
     "texture_cache_gb",
     "zlib_cache_gb"
    ],
    "Advanced"
   ],
   [
    "Troubleshooting",
    [
     "@no_frame_generation",
     "@no_texture_cache",
     "@no_data_cache",
     "@streamline_log"
    ],
    "Advanced"
   ],
   [
    "Faster Rendering",
    [
     "lean_shadow_masks",
     "lean_post",
     "simple_glass_blur",
     "lean_water"
    ],
    "Experimental"
   ]
  ]
 ],
 [
  "game",
  "Game",
  [
   [
    "Starting the Game",
    [
     "@skip_intro",
     "@skip_start",
     "@backup_saves"
    ]
   ],
   [
    "Updates",
    [
     "@check_updates"
    ]
   ]
  ]
 ]
];
const PRESETS = {
 "Series S": {
  "directional_shadow_quality": "medium",
  "local_shadow_quality": "low",
  "shadow_soft_shadows": "high",
  "shadow_alpha_shadow_quality": "low",
  "shadow_alpha_tinted_shadows": "off",
  "shadow_particle_shadows": "on",
  "shadow_grass_shadows": "low",
  "directional_screen_space_shadow_quality": "0",
  "rt_directional_shadows": "off",
  "rt_local_shadows": "off",
  "rt_lod_light_shadows": "off",
  "rt_dynamic_shadows": "on",
  "global_illumination_quality": "medium",
  "ambient_lighting_quality": "medium",
  "volumetrics_lighting_quality": "low",
  "volumetrics_raymarch_quality": "medium",
  "particle_lighting_quality": "low",
  "lens_flares_resolution": "quarter",
  "mirror_quality": "high",
  "lod_scale": "1",
  "vehicle_lod_bias": "0",
  "tessellation": "low",
  "tree_quality": "low",
  "imposter_quality": "medium",
  "hair_quality": "medium",
  "hair_simulation_quality": "low",
  "decal_quality": "high",
  "damage_models": "on",
  "terrain_quality": "low",
  "deepsurface_quality": "high",
  "vehicle_hd_count": "1",
  "vrs": "off",
  "texture_streaming_quality": "low",
  "tex_lod_scale_global": "1",
  "ped_prop_max_texture_quality": "ultra",
  "water_simulation_quality": "medium",
  "water_surface_wave_sim_quality": "medium",
  "motion_blur": "on",
  "motion_blur_limit": "16",
  "motion_blur_scale": "1",
  "bvh_quality": "low",
  "lighting_quality": "medium",
  "alpha_transmission": "high",
  "timecycle_quality": "low"
 },
 "Series X": {
  "directional_shadow_quality": "high",
  "local_shadow_quality": "high",
  "shadow_soft_shadows": "high",
  "shadow_alpha_shadow_quality": "medium",
  "shadow_alpha_tinted_shadows": "on",
  "shadow_particle_shadows": "on",
  "shadow_grass_shadows": "medium",
  "directional_screen_space_shadow_quality": "0",
  "rt_directional_shadows": "off",
  "rt_local_shadows": "off",
  "rt_lod_light_shadows": "off",
  "rt_dynamic_shadows": "on",
  "global_illumination_quality": "medium",
  "ambient_lighting_quality": "medium",
  "volumetrics_lighting_quality": "medium",
  "volumetrics_raymarch_quality": "medium",
  "particle_lighting_quality": "high",
  "lens_flares_resolution": "quarter",
  "mirror_quality": "high",
  "lod_scale": "1",
  "vehicle_lod_bias": "0",
  "tessellation": "high",
  "tree_quality": "medium",
  "imposter_quality": "medium",
  "hair_quality": "high",
  "hair_simulation_quality": "high",
  "decal_quality": "high",
  "damage_models": "on",
  "terrain_quality": "medium",
  "deepsurface_quality": "high",
  "vehicle_hd_count": "2",
  "vrs": "off",
  "texture_streaming_quality": "medium",
  "tex_lod_scale_global": "1",
  "ped_prop_max_texture_quality": "ultra",
  "water_simulation_quality": "high",
  "water_surface_wave_sim_quality": "high",
  "motion_blur": "on",
  "motion_blur_limit": "16",
  "motion_blur_scale": "1",
  "bvh_quality": "high",
  "lighting_quality": "medium",
  "alpha_transmission": "high",
  "timecycle_quality": "medium"
 },
 "PS5 Pro": {
  "directional_shadow_quality": "low",
  "local_shadow_quality": "low",
  "shadow_soft_shadows": "high",
  "shadow_alpha_shadow_quality": "high",
  "shadow_alpha_tinted_shadows": "on",
  "shadow_particle_shadows": "on",
  "shadow_grass_shadows": "medium",
  "directional_screen_space_shadow_quality": "0",
  "rt_directional_shadows": "on",
  "rt_local_shadows": "on",
  "rt_lod_light_shadows": "on",
  "rt_dynamic_shadows": "on",
  "global_illumination_quality": "high",
  "ambient_lighting_quality": "medium",
  "volumetrics_lighting_quality": "medium",
  "volumetrics_raymarch_quality": "medium",
  "particle_lighting_quality": "high",
  "lens_flares_resolution": "quarter",
  "mirror_quality": "high",
  "lod_scale": "1",
  "vehicle_lod_bias": "0",
  "tessellation": "high",
  "tree_quality": "medium",
  "imposter_quality": "medium",
  "hair_quality": "high",
  "hair_simulation_quality": "high",
  "decal_quality": "high",
  "damage_models": "on",
  "terrain_quality": "medium",
  "deepsurface_quality": "high",
  "vehicle_hd_count": "2",
  "vrs": "off",
  "texture_streaming_quality": "medium",
  "tex_lod_scale_global": "1",
  "ped_prop_max_texture_quality": "ultra",
  "water_simulation_quality": "high",
  "water_surface_wave_sim_quality": "high",
  "motion_blur": "on",
  "motion_blur_limit": "16",
  "motion_blur_scale": "1.5",
  "bvh_quality": "ultra",
  "lighting_quality": "medium",
  "alpha_transmission": "high",
  "timecycle_quality": "medium"
 }
};
