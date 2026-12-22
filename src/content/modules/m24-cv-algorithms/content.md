This module is the algorithm toolbox of industrial 2D vision: how pixels become edges, blobs, contours and fitted geometry, and how those become **validated millimetres**. Each algorithm comes with its mathematics, inputs and outputs, tuning parameters and typical failure modes. OpenCV notation is used throughout (C++/Python names; the C# wrappers OpenCvSharp and Emgu CV mirror them closely).

> [!TIP] Try it yourself
> Open the [image playground](/playground) and apply Gaussian, median, threshold, Sobel, Canny and morphology filters to your own images while reading. Watching a parameter change the output builds intuition faster than any formula.

```widget
diagram:m24-measurement-pipeline
```

## OpenCV fundamentals

### Engineering dossier: the image container (`cv::Mat`)

| Aspect | Detail |
|---|---|
| What is it? | `cv::Mat` is OpenCV's n-dimensional array: a small **header** (size, type, step, pointer) plus a **reference-counted** data block. |
| Why is it needed? | One container for camera frames, intermediate results, kernels and matrices, with cheap copies of headers and explicit deep copies. |
| Physical / mathematical principle | Row-major 2D array; element address = data + y·step + x·elemSize. |
| Internal operation | Assignment copies the header and increments the ref-count; `clone()`/`copyTo()` copy pixels; data is freed when the last header goes away. |
| Hardware involved | CPU caches and SIMD (row-contiguous data is fast); optional GPU (`cv::UMat`, CUDA). |
| Algorithms / protocols | Ref-counting, ROI views, continuous vs non-continuous memory (`isContinuous()`). |
| Input representation | Camera buffer (can be wrapped *without copy* via the `Mat(rows, cols, type, ptr, step)` constructor). |
| Output representation | Any processed image or matrix. |
| Interface to next component | Every OpenCV function takes `InputArray`/`OutputArray` (Mat, UMat, vector). |
| Key engineering parameters | **Depth** (`CV_8U`, `CV_16U`, `CV_16S`, `CV_32F`, `CV_64F`), **channels** (1–4), type = depth + channels (e.g. `CV_8UC3`), `step` (bytes per row, may include padding). |
| Selection & configuration | Use `CV_8U` for acquisition/threshold/morphology, `CV_16S`/`CV_32F` for gradients and arithmetic that can go negative or overflow. |
| Common misconceptions | "`Mat b = a;` copies the image." It shares the data, so changing b changes a. |
| Limitations | A Mat wrapping a camera buffer does not own it: it becomes invalid after the buffer is requeued (see [Module 23](/learn/software-integration)). |
| Troubleshooting | Corrupted/sheared images → wrong `step` when wrapping a padded buffer. Wrapped gradients → computing Sobel into `CV_8U` (negative values clipped). |
| Industrial use | Every OpenCV-based inspection program. |

### Depth, channels, saturation

8-bit arithmetic **saturates**: `saturate_cast<uchar>(250 + 10) = 255`, not 4. Differences such as gradients are negative, so compute them in `CV_16S` or `CV_32F` and convert back with `convertScaleAbs` for display only.

### ROI without copying

```python
roi = img[100:300, 200:500]      # NumPy slice: a view, no copy
roi[:] = 0                       # modifies img!
patch = img[100:300, 200:500].copy()   # explicit deep copy
```

In C++: `cv::Mat roi = img(cv::Rect(200, 100, 300, 200));` (x, y, width, height). Processing only an ROI is the cheapest optimisation in machine vision. A 200 × 300 ROI of a 5 MP image is 60,000 / 5,013,504 = 1.2 % of the pixels.

### BGR and colour conversion

`imread` returns colour images in **BGR** order (a historical convention). Mixing up BGR and RGB swaps red and blue, which breaks colour checks silently. Grey conversion with `cvtColor(src, dst, COLOR_BGR2GRAY)` uses the Rec. 601 luma weights:

$$
Y = 0.299\,R + 0.587\,G + 0.114\,B
$$

For colour-based segmentation, convert to **HSV** (hue separates colour from brightness) or **Lab** (perceptual distances). In OpenCV's 8-bit HSV, hue is stored as H/2 in 0…179 (so it fits in a byte). Red wraps around 0/179, so a red threshold needs two ranges.

> [!WARNING] Bayer and packed camera formats
> A camera's `BayerRG8` frame is *not* a grey image. Demosaic it first (`COLOR_BayerRG2BGR` etc.; note that OpenCV's Bayer naming convention can differ from GenICam's, so verify with a coloured target). `Mono12p`/`Mono10p` must be unpacked to 16-bit before OpenCV can use them.

## Image acquisition into OpenCV

Industrial cameras deliver buffers through vendor SDKs, not through `cv::VideoCapture`. The robust pattern:

1. Get the buffer pointer, width, height, stride and pixel format from the SDK.
2. Wrap it: `cv::Mat(h, w, CV_8UC1, ptr, stride)` for Mono8 (or 16-bit for unpacked Mono12).
3. Process immediately, or `clone()` if the buffer must be requeued before processing ends.

> [!MISCONCEPTION] "VideoCapture works with my GigE camera, so it's fine"
> Generic backends rarely expose triggering, exact exposure, chunk timestamps or buffer control. They may silently convert pixel formats. Use the vendor SDK or a GenTL consumer for production.
