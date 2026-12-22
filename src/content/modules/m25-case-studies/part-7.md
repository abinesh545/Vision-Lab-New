### Processing pipeline: from point cloud to bag dimensions

The steps below apply to any overhead 3D sensor (and are what the D405 bench prototype should develop).

#### Step 1: Conveyor plane calibration (RANSAC plane fit)

Capture the **empty belt** (several frames or a full encoder revolution of the belt). Fit a plane $n^\top p + d = 0$ with $\lVert n\rVert = 1$:

1. RANSAC: pick 3 random points → plane → count inliers within τ (e.g. 3σ of the belt-surface noise). Iterations from $N = \log(1-p)/\log(1-w^3)$ (see [Module 24](/learn/cv-algorithms?s=geometric-fitting)).
2. Refine on the inliers by least squares: the normal is the singular vector of the smallest singular value of the centred inlier coordinates.
3. Orient n to point **up** (towards the sensor). Height of any point: $h(p) = n^\top p + d$.
4. Build a **belt frame**: z = n; x = belt travel direction (from encoder-correlated motion of a target, projected onto the plane); y = z × x.

> [!CALCULATED] Why not just use the camera's z axis?
> If the sensor is tilted by only 1° relative to the belt, using raw camera Z as "height" creates an error that grows across the belt: 1000 mm × tan 1° = **17.5 mm** from one side of the belt to the other, which exceeds the ±10 mm budget. The plane fit removes it.

> [!TIP] Re-check the plane
> Belts sag, wear and get replaced, and sensor brackets get bumped. Re-fit the plane automatically during gaps between bags, and alarm if the normal changes by more than about 0.2° or the offset by more than a few mm.

#### Step 2: Point-cloud filtering

* **Crop** to the belt volume (between side guides, 0 < h < h_max).
* **Voxel-grid downsampling**: replace all points in each voxel (e.g. 5 mm cube) by their centroid. A 1280 × 720 depth image (921,600 points) typically drops to around 10⁵ points (ESTIMATE, scene-dependent), making the next steps fast and density uniform.
* **Statistical outlier removal** (PCL `StatisticalOutlierRemoval`): for each point, compute the mean distance to its k nearest neighbours (e.g. k = 20). Points whose mean distance exceeds μ + α·σ of the global distribution (α ≈ 1–2) are removed. This removes isolated flying pixels and speckle.
* Optionally, **radius outlier removal** (fewer than m neighbours within r → remove) and an edge filter for ToF flying pixels at depth discontinuities.

#### Step 3: Object segmentation

* **Height above plane**: keep points with h > h_min (e.g. 20 mm, above belt noise, cleats and debris).
* **Clustering**: Euclidean cluster extraction (connected points within a tolerance, e.g. 2–3 voxel sizes; min/max cluster size) separates bags and removes small items (tags, straps lying flat). Equivalent 2D approach: rasterise into a **height-map image** (e.g. 5 mm cells), threshold h > h_min, then connected components (the same algorithms as in [Module 24](/learn/cv-algorithms)).
* **Touching bags** form one cluster. Detect implausible sizes or shapes (two height maxima, concave footprint) and flag them for manual handling. Do not guess.

#### Step 4: Bounding boxes

| Box | How | Pros | Cons |
|---|---|---|---|
| **AABB** (axis-aligned) | min/max of x, y (belt frame) and h | Trivial, fast | Overestimates rotated bags badly |
| **PCA box** | Principal axes of the footprint's 2D covariance; extents along them | Handles rotation; fast | Not minimal; handles/wheels and uneven point density skew the axes |
| **Minimum-area rectangle** | Convex hull of the footprint, then **rotating calipers** over hull edges; the optimal rectangle has one side collinear with a hull edge (Freeman & Shapira 1975) | Minimal enclosing rectangle, deterministic; OpenCV `minAreaRect` | Sensitive to outliers on the hull, so filter first |
| **3D OBB** | Full 3D PCA or minimum-volume box | For tilted/irregular objects | Bags rest on the belt, so 2D footprint + height is usually right |

> [!EXAMPLE] AABB vs minimum-area rectangle for a rotated bag
> Bag footprint 800 × 500 mm, rotated 30° on the belt.
> AABB along travel: 800 cos 30° + 500 sin 30° = 692.8 + 250 = **942.8 mm**. Across: 800 sin 30° + 500 cos 30° = 400 + 433.0 = **833.0 mm**.
> Area 942.8 × 833.0 = 785,352 mm² vs the true 400,000 mm², an **overestimate of 96 %**. The minimum-area rectangle returns 800 × 500 mm (± measurement noise).

> [!MODEL] PCA orientation
> For footprint points with covariance $C = \frac{1}{N}\sum (q_i - \bar q)(q_i - \bar q)^\top$, the major axis is the eigenvector of the largest eigenvalue of C. For a filled rectangle this matches the true orientation, but asymmetries (handles, wheels, uneven sampling) tilt it by several degrees. Use the minimum-area rectangle for reporting, and PCA as a fast initial estimate.
