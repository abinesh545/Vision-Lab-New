## Laser displacement sensors

Point (single-spot) sensors measure **one distance** very precisely and very fast. They are not imaging devices, but in production they often beat cameras for thickness, runout, flatness (with a scanning axis) and gap measurement.

### Point laser triangulation

A laser spot is imaged onto a line sensor (PSD or CMOS line) at a triangulation angle. The same physics as [Module 21](/learn/laser-triangulation) applies, reduced to one point.

| Aspect | Detail |
|---|---|
| Measurement | Distance to one spot, sampled at kHz to tens of kHz (ESTIMATE). |
| Strengths | Cheap, robust, high speed, simple analogue/IO-Link/fieldbus output; resolution in the µm class for short-range heads (ESTIMATE). |
| Weaknesses | Speckle and colour/material transitions shift the spot centroid; shiny surfaces need specular mounting; one point only. |
| Typical use | Thickness (two sensors opposite each other), height checks, runout, presence, roll-gap control. |

### Confocal chromatic sensors

| Aspect | Detail |
|---|---|
| What is it? | White light is focused by a lens with deliberately large **axial chromatic aberration**. Each wavelength focuses at a different distance. Reflected light goes back through a pinhole to a spectrometer. Only the wavelength in focus at the surface passes the pinhole efficiently, so the spectral peak encodes the distance. |
| Strengths | Coaxial (no shadowing), works on mirrors, glass and transparent layers (one peak per interface → **thickness of glass/films** from a single side), nm-class resolution (ESTIMATE). |
| Weaknesses | Small measuring ranges (fractions of a mm to tens of mm; ESTIMATE), small working distance, more expensive per point; the measuring spot is small, so dust matters. |
| Typical use | Glass and wafer thickness, display stacks, precision step heights, roughness profiles, medical tubing. Line versions (hundreds of points) exist for 2D profiles. |

> [!TIP] Triangulation or confocal?
> Transparent, mirror-like or multi-layer → confocal. Diffuse, larger range, lower cost → triangulation. Confocal is also preferred inside narrow grooves, because it has no triangulation angle and so no shadowing.

## Measurement light curtains

### Engineering dossier: measurement light curtains

| Aspect | Detail |
|---|---|
| What is it? | An emitter bar and a receiver bar with many parallel beams at a fixed **beam pitch**. Beams interrupted by an object are reported as a pattern. |
| Why is it needed? | Robust, simple height/width/position measurement of objects passing through, insensitive to colour and texture; no image processing. |
| Physical / mathematical principle | Binary beam interruption. Object extent = number (or index range) of blocked beams × pitch. |
| Internal operation | Beams are switched **sequentially** (one emitter-receiver pair at a time) to avoid optical crosstalk. One full scan takes $t_{scan} = N_{beams}\cdot t_{beam}$. |
| Hardware involved | IR LED emitters, photodiode receivers, synchronisation (cable or optical), controller with fieldbus/IO-Link/analogue output. |
| Algorithms / protocols | Evaluation functions: first/last blocked beam (height), number of blocked beams, blocked-beam index ranges; cross-beam/diagonal scanning for finer resolution. |
| Input representation | Beam on/off states per scan. |
| Output representation | Height, width, edge positions, beam pattern; combined with an encoder → object length and a silhouette. |
| Interface to next component | PLC via fieldbus/IO-Link/analogue; a host can assemble scans into 2D silhouettes. |
| Key engineering parameters | Beam pitch (e.g. 2.5–50 mm; ESTIMATE), length of the curtain, range between bars, scan time, minimum object size. |
| Selection & configuration | Choose the pitch from the required resolution. Check scan time against conveyor speed (length resolution = v × t_scan). |
| Common misconceptions | "A measuring light curtain is a safety device." **Safety** light curtains (IEC 61496 types, PL ratings) and measuring curtains are different products with different certification. |
| Limitations | Measures *shadows* (silhouettes), not 3D surfaces: concave tops and overhangs are invisible; transparent film may not block beams; resolution = pitch (unless cross-beam). |
| Troubleshooting | Ghost blocked beams → dirt or misalignment. Sporadic misses at high speed → scan time too long. Flickering edges → object exactly at a beam boundary. |
| Industrial use | Parcel/baggage height and width checks, overheight detection, sawmill log and board dimensioning, car wash profiles, sorting by size. |

> [!EXAMPLE] Resolution of a measuring light curtain on a conveyor
> Curtain 1000 mm long, beam pitch 5 mm → 1000 / 5 = 200 beams. Assume 30 µs per beam (ASSUMPTION; read the real scan time from the datasheet) → $t_{scan}$ = 200 × 30 µs = **6 ms**.
> Conveyor 1 m/s → the object moves 1000 mm/s × 0.006 s = **6 mm per scan**.
> So the height resolution is 5 mm (one pitch) and the length/edge resolution along the travel direction is about 6 mm (one scan), plus encoder quantisation.
> The minimum reliably detected object is roughly pitch + beam/optics diameter (ESTIMATE). Check the datasheet's "minimum object size".

> [!MODEL] Height from a horizontal-beam curtain
> With a vertical curtain (beams horizontal, stacked vertically, across the conveyor), height ≈ (index of the highest blocked beam + 1) × pitch. The true height lies between that value and one pitch lower, so the quantisation error is uniform over [0, pitch]. Its standard deviation is pitch/√12 = 5/3.46 = **1.44 mm** for a 5 mm pitch.
