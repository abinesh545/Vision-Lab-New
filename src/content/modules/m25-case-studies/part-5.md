## Case 7: Airport baggage dimensioning

```widget
diagram:m25-baggage-dimensioning
```

### Requirements

> [!ASSUMPTION] Project requirements (illustrative)
> * Check-in / induction conveyor, belt width **1000 mm** between side guides, belt speed **0.5 m/s** (check-in belts are often slower than sortation belts; verify on site).
> * Bags up to about 900 × 700 × 600 mm (L × W × H); soft and hard shells; black, shiny, patterned; straps and handles; occasionally two bags close together.
> * Output per bag: length, width, height (oriented box), optionally volume; target accuracy **±10 mm per dimension** (1σ about 5 mm), throughput 1 bag every 2–3 s.
> * Results to the baggage handling system (BHS) PLC, keyed by bag tracking ID / encoder position.

> [!ASSUMPTION] Airline and IATA size context, to verify
> Many airlines limit checked bags to **158 cm linear dimension (L + W + H)**. IATA's 2015 "Cabin OK" cabin-bag guideline was **55 × 35 × 20 cm**. Airline rules vary and change. Typically measured dimensions *include* wheels and handles. Confirm the applicable rule set (airline, airport, IATA guidance) before defining the measurement definition. If the system is used for **billing**, legal-metrology approval may be required (e.g. OIML R 129 "multi-dimensional measuring instruments", national type approval). Clarify this at project start.

### Approach A: measuring light curtains + encoder

* **Height curtain**: vertical bars on both sides of the belt, horizontal beams stacked vertically, giving height as the highest blocked beam.
* **Width/length curtain**: a curtain whose beams pass **vertically through a gap between two conveyor sections**. The blocked beams across the belt give the width profile; the encoder counts while blocked give the length.
* Stacking the width profiles at every encoder step gives the bag's **2D silhouette** (top-down footprint), which is enough to compute an oriented box.

> [!CALCULATED] Resolution of the curtain approach
> 5 mm beam pitch → height and width quantised to 5 mm (σ = 5/√12 = **1.44 mm** each).
> Scan time 6 ms (ESTIMATE, 200 beams × 30 µs) at 0.5 m/s → 3 mm per scan along travel.
> Encoder 0.1 mm/count → length quantisation negligible.

Strengths: insensitive to colour, gloss and texture; robust; no point cloud processing; low cost. Weaknesses: measures only the silhouette (the maximum height anywhere, no surface shape); the conveyor gap is a mechanical change; height comes from a side view, so two bags side by side cannot be separated in height.

### Approach B: overhead 3D sensor

A 3D sensor above the belt builds a **height map** of each bag:

* **Area 3D camera** (ToF, active stereo or structured light): one or a few snapshots per bag, triggered by encoder position.
* **Laser line profiler** (wide-range head, e.g. SR71600 class: 1600 mm reference distance, X width up to 1600 mm, 100–2200 Hz, 3200 points per profile, VERIFIED in [Module 21](/learn/laser-triangulation)) scanning the bag as the belt moves.

> [!CALCULATED] Line profiler on the baggage belt
> 0.5 m/s at 500 Hz → pitch 500 / 500 = **1 mm** along travel. X spacing 1600 mm / 3200 = **0.5 mm** across. A 900 mm bag → 900 profiles × 3200 points ≈ 2.9 M points, which is plenty.
> Occlusion: with a triangulation angle, tall bags shadow the belt behind/beside them, so the belt plane must be visible in front and behind. Two heads (or a camera on each side of the laser) reduce shadowing.

### Technology trade-offs for baggage

| Criterion | Passive/active stereo | Structured light (multi-shot) | Laser line triangulation | ToF area camera | Light curtains |
|---|---|---|---|---|---|
| Moving bag at 0.5 m/s | Single shot: OK | Multi-pattern: motion artefacts unless very fast sequences | Designed for motion | Single shot: OK | Designed for motion |
| Black / dark bags | Passive: poor; active: moderate | Moderate | Good with laser power/exposure | Moderate (noisy) | Excellent |
| Shiny hard shells | Moderate | Difficult (specular) | Difficult but manageable | Multipath/dropouts | Excellent |
| Accuracy at ~1–2 m | Z²-limited (cm class) | mm–cm | mm class | ±5–20 mm class | ± pitch |
| Full belt width coverage | Wide FOV needed | Needs a bright, large projector | Wide heads exist | Good | Good |
| Ambient light (indoor halls, skylights) | Good | Sensitive | Good | Moderate | Good |
| Output | Depth image | Depth image | Height map | Depth image | Silhouette + max height |
| Cost (ESTIMATE) | Low–medium | High | Medium–high | Low–medium | Low–medium |

> [!PRINCIPLE] Matching technology to the task
> For moving, varied, often dark luggage with a ±10 mm requirement, the strongest candidates are a **laser line profiler** (accuracy, motion-native) or a **ToF / active-stereo area camera** (cost, simplicity), optionally combined with a **light curtain** for robust maximum height. Multi-shot structured light fits poorly because the bag moves during the sequence.
