#### Step 5: Height with percentiles, not the maximum

The maximum height of a cluster is decided by its **single worst point**: a flying pixel, a reflection spike, a strap sticking up. Use a high **percentile** of the heights instead:

> [!EXAMPLE] Max vs P99
> A bag's top surface gives 20,000 height-map cells around a true height of 450 mm (noise σ = 4 mm). 60 cells (0.3 %) are flying-pixel outliers at up to 530 mm.
> **Max** = 530 mm → **+80 mm** error.
> **P99** (the 19,800th of 20,000 sorted values) is not affected by the outliers, because they are only 0.3 % < 1 %. For the Gaussian top surface it lies about 2.33σ above the mean: 450 + 9.3 ≈ **459 mm**. That is a small, *systematic* bias, which calibration on reference boxes removes.
> P95 is more robust (tolerates up to 5 % outliers) but sits lower on sloped or domed tops (soft bags). Choose the percentile with the reference-box data, and document whether handles count as part of the height.

#### Step 6: Volume estimation

Two different quantities, so agree with the customer which one is wanted:

* **Box volume** $V_{box} = L \cdot W \cdot H$ from the oriented box. This is what size rules and most tariffs use.
* **Height-map integration** $V_{map} = \sum_{i,j} h_{ij}\,A_{cell}$ is the "occupied" volume of the visible upper surface, assuming the space below it is solid.

> [!EXAMPLE] Box vs integrated volume
> Soft duffel bag: oriented box 800 × 450 × 350 mm → $V_{box}$ = 0.126 m³. Its domed shape integrates (5 × 5 mm cells, $A_{cell}$ = 25 mm²) to an illustrative $V_{map}$ ≈ 0.092 m³, i.e. **27 % less**. A hard-shell case gives nearly equal values.
> A systematic height bias of +2 mm over a 0.36 m² footprint adds 0.36 × 0.002 = 0.00072 m³ = **0.72 L**, which is negligible here but shows why the plane offset must be accurate.

> [!WARNING] What the overhead view cannot see
> Overhangs and bulges *below* the widest point are hidden. Integration fills the hidden space under the surface (overestimates the occupied volume), while the footprint shows the widest outline (correct for box dimensions).

#### Step 7: Conveyor encoder synchronisation

* Every frame or profile carries an **encoder stamp** (latched in hardware at exposure, or interpolated from timestamps). Belt position of a point: $x_{belt} = x_{sensor} + (e_k - e_0)\cdot s_{enc}$.
* At 0.5 m/s, a 1 ms mismatch between exposure and encoder reading is 0.5 mm, fine for ±10 mm but it adds up with other errors. Latch the encoder in hardware if possible.
* **Snapshot cameras**: trigger at a computed encoder count after a photo-eye, so the bag is centred in the FOV. For bags longer than the FOV, take several frames and stitch them using the encoder offsets.
* Pass results to the BHS PLC keyed by the **bag tracking ID / encoder position**, not by arrival time.
* Risk: bags sliding on inclines or during accelerations, because the encoder measures the belt.

#### Step 8: Robot or gantry integration

If bags are to be handled automatically (e.g. loading into ULD containers or carts):

1. **Belt → robot calibration**: place a target on the belt, measure it with the 3D sensor, move the belt by a known encoder distance, touch the target points with the robot. Solve the rigid transform with SVD (Kabsch/Umeyama).
2. **Conveyor tracking**: the robot controller reads the same encoder. Pick position $x_{pick} = x_{meas} + (e_{now} - e_{meas})\,s_{enc}$.
3. **Grasp pose** from the oriented box: centre (x, y), yaw (rectangle angle, with 180° ambiguity resolved by handle/wheel detection if needed), approach height from the top-height estimate.
4. Safety: robot cell guarding is a separate certified function. The vision system is not a safety device.

### Accuracy validation

> [!ASSUMPTION] Validation plan (illustrative)
> * **Reference boxes**: three rigid boxes (e.g. 300 × 200 × 150, 600 × 400 × 300, 900 × 700 × 600 mm), measured with calibrated instruments (uncertainty ≈ 1 mm), plus versions wrapped in black matte and shiny foil.
> * **Test matrix**: positions (left/centre/right), rotations (0°, 15°, 30°, 45°), belt speeds (0.4/0.5/0.6 m/s), 30 passes each.
> * **Metrics per dimension**: bias, σ, max error, and success rate (valid result delivered).
> * **Acceptance**: |bias| + 2σ ≤ 10 mm per dimension; ≥ 99.5 % valid results on single bags; touching bags correctly flagged.
> * **Real-bag trial**: several hundred bags compared against manual measurement, with the defined rule (handles/wheels included or not).
> * If used for **billing**, follow the applicable legal-metrology procedure (e.g. OIML R 129 based type approval), to be confirmed with the authority.

### Cost and practical feasibility

> [!ESTIMATE] Indicative comparison
> Cost bands are rough hardware-only list-price classes (USD) for orientation: low < 2k, medium 2–10k, high 10–40k. Integration, mechanics, software and validation typically cost as much as the sensors or more.

| Option | Hardware cost | Expected accuracy (L/W/H) | Dark / shiny bags | Point cloud / shape | Integration effort | Verdict |
|---|---|---|---|---|---|---|
| Light curtains (height + gap curtain) + encoder | Low–medium | ±(pitch) ≈ ±5 mm quantisation | Excellent | Silhouette only | Medium (conveyor gap) | Robust, proven; limited shape info |
| Industrial ToF camera overhead | Low–medium | ≈ ±5–15 mm (multipath, dark bags) | Moderate | Yes (lower resolution) | Low–medium | Good cost/benefit; validate on dark bags |
| Industrial active stereo overhead | Low–medium | ≈ ±5–20 mm at 1–2 m | Moderate | Yes | Low–medium | Similar to ToF; sunlight robust |
| Wide-range laser line profiler(s) | Medium–high | ≈ ±1–5 mm | Good (laser power), shiny: care | Yes, dense | Medium (two heads vs shadows) | Best accuracy; higher cost |
| Structured light (multi-shot) | High | mm class (static) | Moderate | Yes | High | Poor fit for moving bags |
| RealSense D405 | Low | ±10 mm only within 0.5 m; much worse beyond (extrapolated) | Poor (no projector) | Yes | Low | **Research/prototyping only** |
| Hybrid: light curtain + ToF/laser | Medium–high | Best of both | Excellent | Yes | Medium–high | Recommended where both robustness and shape are needed |

### Risks (baggage case)

* Bag-handling dynamics: tumbling, bags leaning on guides, bags touching.
* Straps, tags and handles: the measurement definition must state whether they are included.
* Material extremes: black velvet, mirror-like shells, transparent wrapping film (light curtains may see through thin clear film).
* Environment: dust, vibration of the sensor bridge, skylight sunlight affecting ToF/active stereo.
* Maintenance: window cleaning, belt replacement (re-fit the plane), encoder wheel slip.
