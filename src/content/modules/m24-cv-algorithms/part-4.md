## Morphology

Binary (and grey) morphology probes an image with a **structuring element** $B$ (rectangle, ellipse, cross).

| Operation | Set definition | Effect | OpenCV |
|---|---|---|---|
| Erosion | $A \ominus B = \{z \mid B_z \subseteq A\}$ | Shrinks objects, removes specks smaller than B, splits thin bridges | `erode` |
| Dilation | $A \oplus B = \{z \mid (\hat B)_z \cap A \neq \emptyset\}$ | Grows objects, fills small holes/gaps | `dilate` |
| Opening | $A \circ B = (A \ominus B) \oplus B$ | Removes small objects and protrusions, keeps size of large ones | `morphologyEx(MORPH_OPEN)` |
| Closing | $A \bullet B = (A \oplus B) \ominus B$ | Fills small holes and gaps, keeps size of large ones | `morphologyEx(MORPH_CLOSE)` |
| Gradient | $(A \oplus B) - (A \ominus B)$ | Outline | `MORPH_GRADIENT` |
| Top-hat | $A - (A \circ B)$ | Small bright details on varying background | `MORPH_TOPHAT` |

$B_z$ is B translated to z; $\hat B$ is B reflected. For grey images, erosion and dilation become local min and max filters.

* **Parameters**: element shape and size, iterations (k iterations of a 3 × 3 ≈ one (2k+1) × (2k+1) element for rectangles).
* **Failure modes**: opening deletes thin but real features (scratches); closing merges neighbouring objects; anisotropic elements bias dimensions in one direction.

> [!MISCONCEPTION] "Opening and closing don't change measurements"
> They are idempotent and preserve shapes that "fit" the element, but corners get rounded by the element's radius and narrow necks disappear. Measure areas and widths on the original mask or edges, and use morphology to *clean the mask for detection*.

## Contours

`findContours` implements the **Suzuki–Abe (1985) border-following** algorithm. It scans the binary image row by row. When it meets a border pixel that has not been visited (a 0→1 transition for an outer border, or a 1→0 for a hole border), it follows the border around the object, labelling it with a sequential number, and records the **topological hierarchy** (which contour is inside which).

| Item | Detail |
|---|---|
| Input | Binary image (non-zero = foreground). |
| Output | Contours (point lists) + hierarchy [next, previous, first child, parent]. |
| Modes | `RETR_EXTERNAL` (outer only), `RETR_LIST`, `RETR_CCOMP` (two levels), `RETR_TREE` (full hierarchy). |
| Approximation | `CHAIN_APPROX_NONE` (all points), `CHAIN_APPROX_SIMPLE` (compresses straight segments to endpoints). |
| Uses | `contourArea`, `arcLength`, `boundingRect`, `minAreaRect`, `fitEllipse`, `approxPolyDP`, `convexHull`. |
| Failure modes | Touching objects merge into one contour; noise creates jagged borders and inflated perimeters; contour points are integer pixel positions. |

## Connected components

Connected-component labelling assigns a unique label to each set of connected foreground pixels (4- or 8-connectivity), classically with a **two-pass** algorithm plus union-find to merge label equivalences. `connectedComponentsWithStats` returns, per label, the area, bounding box and centroid in one pass.

* **4- vs 8-connectivity**: a diagonal chain of pixels is one object in 8-connectivity but many in 4-connectivity. Choose consistently (and use the opposite connectivity for background/holes for topological consistency).
* Faster than contours when you only need statistics; contours are needed for shape analysis.

## Blob analysis

### Engineering dossier: blob analysis

| Aspect | Detail |
|---|---|
| What is it? | Measuring properties of segmented regions: area, centroid, orientation, bounding boxes, perimeter, circularity, convexity, holes. |
| Why is it needed? | It is the workhorse for presence, counting, sorting, defect sizing and coarse localisation. |
| Physical / mathematical principle | Image moments: $m_{pq} = \sum_x\sum_y x^p y^q\, I(x,y)$ (I binary or grey-weighted). |
| Internal operation | Segment (threshold + morphology) → label → compute moments/stats per region → filter by features. |
| Hardware involved | CPU; some smart cameras do it in firmware. |
| Algorithms / protocols | `moments`, `connectedComponentsWithStats`, `contourArea`, `minAreaRect`, `HuMoments`. |
| Input representation | Binary mask (optionally grey values for weighted centroids). |
| Output representation | Table of features per blob. |
| Interface to next component | Decision logic (good/bad), robot coordinates (centroid + orientation), fine measurement ROIs. |
| Key engineering parameters | Threshold, min/max area, feature limits, connectivity. |
| Selection & configuration | Filter by area first (removes noise), then shape features. |
| Common misconceptions | "Pixel-count area is exact." Boundary pixels are partially covered, so area quantisation error scales with perimeter. |
| Limitations | Depends entirely on segmentation quality; touching objects merge; perimeter of digital shapes is biased. |
| Troubleshooting | Area flickers between frames → threshold on a noisy edge slope; smooth, or use grey-weighted measures. |
| Industrial use | Counting tablets, detecting voids, sorting by size, locating parts for pick-and-place. |

**Centroid** and **orientation** from moments, with central moments $\mu_{pq}$ taken about the centroid:

$$
\bar x = \frac{m_{10}}{m_{00}},\quad \bar y = \frac{m_{01}}{m_{00}},\qquad
\theta = \tfrac12\operatorname{atan2}\!\left(2\mu_{11},\; \mu_{20} - \mu_{02}\right)
$$

**Circularity** (form factor): $C = 4\pi A / P^2$, equal to 1 for a perfect circle and smaller for elongated or ragged shapes. On a pixel grid the perimeter is overestimated (`arcLength` on a staircase), so even a good circle gives C below 1 (often about 0.85–0.95; ESTIMATE). Compare against reference parts rather than against 1.

**Bounding boxes**: axis-aligned (`boundingRect`) vs rotated minimum-area (`minAreaRect`, computed by rotating calipers on the convex hull). Use the rotated box for the length/width of tilted parts.

> [!EXAMPLE] Centroid from moments
> A blob of 3 pixels at (10, 5), (11, 5), (12, 8): m₀₀ = 3, m₁₀ = 33, m₀₁ = 18 → centroid (11.0, 6.0).
