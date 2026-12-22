
## Lens mount and flange focal distance

```widget
diagram:m04-mount-image-circle
```

### Engineering dossier: C-mount

| Aspect | Detail |
|---|---|
| What is it? | A screw lens mount: 1″ diameter, 32 threads per inch (1″-32 UN 2A), with a flange focal distance (FFD) of 17.526 mm (0.690″). |
| Why is it needed? | The thread holds the lens; the FFD guarantees that the lens's image plane lands on the sensor when the lens is at its infinity stop. |
| Physical / mathematical principle | The lens is designed so that its rear focal plane is 17.526 mm (in air) behind the mount flange. |
| Internal operation | Lens flange seats against the camera's mount face; sensor (plus cover glass/filters) sits at the matching optical distance. |
| Hardware involved | C-mount cameras and lenses; CS-mount (same thread, FFD 12.526 mm); 5 mm C-to-CS spacer rings; extension tubes; adapters to M42, F-mount, etc. |
| Algorithms / protocols | — |
| Input representation | Mechanical: thread, FFD, max lens protrusion behind the flange. |
| Output representation | Correct focus range from MOD to infinity. |
| Interface to next component | Sensor cover glass and any filter in front of the sensor (each adds optical path). |
| Key engineering parameters | FFD, tolerance (tens of µm), max protrusion, max image circle the mount can pass (C-mount suits formats up to about 1.1″). |
| Selection & configuration | C lens → C camera directly; C lens → CS camera with a 5 mm spacer; CS lens → C camera: not possible (cannot focus). |
| Common misconceptions | "Same thread means compatible" — CS lenses screw into C cameras but can never focus. |
| Limitations | Screw mounts can loosen under vibration; large/heavy lenses need support; FFD tolerance stack-up affects corner sharpness. |
| Troubleshooting | Cannot reach infinity focus → wrong mount type or spacer; one side soft → lens not seated or tilted adapter. |
| Industrial use | The dominant mount for area-scan machine vision cameras up to ~1.1″ sensors. |

> [!PRINCIPLE] Why FFD must be exact
> In [lens optics](/learn/lens-optics) we saw that the depth of focus at f/2.8 is only about ±10 µm for 3.45 µm pixels. An FFD error of 50 µm shifts the focus range: the lens may no longer reach infinity, or its MOD and scale change. Camera makers therefore specify FFD tolerances, and filters added in front of the sensor shift focus by about $t(1 - 1/n)$ (≈ 0.33 mm for 1 mm of n = 1.5 glass).

| Mount | Thread / type | FFD (mm) | Typical use |
|---|---|---|---|
| S-mount (M12) | M12 × 0.5 | not standardised (lens dependent) | Board cameras, small sensors |
| CS | 1″-32 UN | 12.526 | Security, compact cameras |
| C | 1″-32 UN | 17.526 | Industrial area-scan up to ~1.1″ |
| M42 | M42 × 1 | various (vendor-specific) | Large-format area and line scan |
| F (Nikon) | Bayonet | 46.5 | Line scan, large sensors |
| M58, M72, M95 | Threaded | vendor-specific | Large line-scan sensors |

## Sensor format and the "inch" convention

The "2/3-inch" token states the **largest sensor format** the lens is designed for. The inch designation is a historical artefact: it refers to the **outer diameter of a vidicon camera tube**. A 1-inch tube had a usable rectangular image with a diagonal of about 16 mm — roughly two-thirds of 25.4 mm. The naming stuck when solid-state sensors replaced tubes.

> [!PRINCIPLE] Rule of thumb
> Sensor diagonal (mm) ≈ nominal inch size × 16 mm. 2/3″ → 2/3 × 16 ≈ 10.7 mm (nominally 11 mm). It is **not** 2/3 × 25.4 = 16.9 mm.

| Nominal format | Typical active area (mm) | Diagonal (mm) | Example |
|---|---|---|---|
| 1/2.9″ | 4.98 × 3.74 | 6.2 | 1.6 MP, 3.45 µm (e.g. 1440 × 1080) |
| 1/1.8″ | 6.75 × 5.61 | 8.78 | Baumer VCXU.2-57C, Sony IMX548, 2464 × 2048 × 2.74 µm |
| 2/3″ (classic) | 8.8 × 6.6 | 11.0 | Traditional 4:3 definition |
| 2/3″ (5 MP, 3.45 µm) | 8.45 × 7.07 | 11.0 | 2448 × 2048 × 3.45 µm |
| 1″ | 12.8 × 9.6 | 16.0 | Traditional 4:3 definition |
| 1.1″ | 14.2 × 10.4 | 17.6 | 12 MP, 4112 × 3008 × 3.45 µm |

> [!CALCULATED] Active areas from pixel count × pitch
> Except for the classic 4:3 definitions, the dimensions above are computed as pixels × pixel pitch, e.g. $2448 \times 3.45\,\mu\text{m} = 8.446$ mm. Always compute from the actual sensor's resolution and pitch rather than from the nominal format; real formats vary considerably.

## Image circle

The **image circle** is the diameter of the region in the image plane that the lens illuminates with acceptable brightness and sharpness. A sensor is properly covered only if its **diagonal ≤ image circle**. A 2/3″ lens has an image circle of about 11 mm:

* 1/1.8″ sensor (8.78 mm diagonal): fully covered, uses the central 80 % of the circle — usually the best-corrected zone. ✓
* 2/3″ sensor (11.0 mm): exactly covered; corners are at the edge of the design field. ✓ (check corner MTF)
* 1″ sensor (16 mm): corners fall outside → dark, blurred corners. ✗

Using a lens designed for a larger format on a smaller sensor is always optically safe, but the angle of view shrinks (the "crop" effect), and you pay for glass you do not use.
