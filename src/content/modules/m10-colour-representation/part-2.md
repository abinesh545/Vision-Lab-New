> [!EXAMPLE] Worked example: one sRGB pixel to grey three ways
> Pixel (R, G, B) = (200, 100, 50), 8-bit sRGB (gamma-encoded).
>
> **1. BT.601 luma on encoded values:** $0.299 \times 200 + 0.587 \times 100 + 0.114 \times 50 = 59.8 + 58.7 + 5.7 = 124.2$ → **124**.
>
> **2. BT.709 weights on encoded values:** $0.2126 \times 200 + 0.7152 \times 100 + 0.0722 \times 50 = 42.52 + 71.52 + 3.61 = 117.65$ → **118**.
>
> **3. Physically correct (linearise → luminance → re-encode):**
> * Decode sRGB: $200/255 = 0.7843 \to ((0.7843 + 0.055)/1.055)^{2.4} = 0.5776$; $100/255 = 0.3922 \to 0.1274$; $50/255 = 0.1961 \to 0.0319$.
> * Luminance: $Y = 0.2126(0.5776) + 0.7152(0.1274) + 0.0722(0.0319) = 0.1228 + 0.0911 + 0.0023 = 0.2162$.
> * Re-encode: $1.055 \times 0.2162^{1/2.4} - 0.055 = 0.5024$ → $\times 255 = 128.1$ → **128**.
>
> Three "correct" grey conversions give 124, 118 and 128 for the same pixel — a spread of 10 grey levels. A threshold of 120 tuned on one pipeline fails on another.

> [!PRINCIPLE] Which conversion should a measurement system use?
> Be **consistent** first: use the same conversion in development, calibration and production. For photometric work, use linear data (gamma 1.0 from the camera) and luminance weights for the camera's actual primaries — or better, avoid conversion and use a monochrome camera. For OpenCV compatibility, `COLOR_BGR2GRAY` applies BT.601 weights to whatever values it gets (it does not linearise).

## YUV and YCbCr

Video systems separate brightness from colour: one luma component and two **colour-difference** (chroma) components. Strictly, *YUV* refers to the analog PAL/NTSC encoding and *YCbCr* to its scaled, offset digital form; in software, "YUV" is used loosely for YCbCr buffers (NV12, YUYV …), and the U/V letters mean Cb/Cr.

### Engineering dossier: YCbCr

| Aspect | Detail |
|---|---|
| What is it? | A representation with luma $Y'$ and two chroma differences $C_b \propto B' - Y'$, $C_r \propto R' - Y'$. |
| Why is it needed? | Separating chroma allows it to be subsampled and compressed more, because vision is less sensitive to colour detail. |
| Physical / mathematical principle | Linear 3×3 transform of R'G'B' + offsets. |
| Internal operation | Matrix multiply, scale to range, add offsets (16/128). |
| Hardware involved | Camera ISP, video encoders, GPUs, display pipelines. |
| Algorithms / protocols | ITU-R BT.601 (SD), BT.709 (HD), BT.2020 (UHD); JPEG/JFIF full-range variant. |
| Input representation | Gamma-encoded R'G'B'. |
| Output representation | Y'CbCr, 4:4:4 / 4:2:2 / 4:2:0. |
| Interface to next component | JPEG/H.264/H.265 encoders, UVC webcams, display. |
| Key engineering parameters | Matrix (601/709), range (limited/full), subsampling, chroma siting. |
| Selection & configuration | Know which matrix and range the source used; decode with the same. |
| Common misconceptions | "YUV is one format." It is a family: matrix × range × subsampling × layout. |
| Limitations | Subsampled chroma loses colour edge detail; conversion rounding. |
| Troubleshooting | Washed-out greys (16 shown as black?) → range mismatch. Slight hue shifts → 601/709 mismatch. |
| Industrial use | USB webcams (UVC YUYV/NV12/MJPEG), GigE cameras with `YCbCr422_8`, video recording. |

### BT.601 conversion, 8-bit limited ("studio") range

With $R', G', B' \in [0, 1]$ and $E'_Y = 0.299R' + 0.587G' + 0.114B'$:

$$
Y' = 16 + 219\,E'_Y, \qquad C_b = 128 + 224\,\frac{B' - E'_Y}{1.772}, \qquad C_r = 128 + 224\,\frac{R' - E'_Y}{1.402}
$$

In matrix form ($R', G', B' \in [0,1]$):

$$
\begin{bmatrix} Y' \\ C_b \\ C_r \end{bmatrix} =
\begin{bmatrix} 16 \\ 128 \\ 128 \end{bmatrix} +
\begin{bmatrix} 65.481 & 128.553 & 24.966 \\ -37.797 & -74.203 & 112.0 \\ 112.0 & -93.786 & -18.214 \end{bmatrix}
\begin{bmatrix} R' \\ G' \\ B' \end{bmatrix}
$$

Limited range: $Y' \in [16, 235]$, $C_b, C_r \in [16, 240]$, neutral chroma = 128. Codes outside are headroom/footroom (and 0/255 are reserved for sync in some interfaces).

**BT.709** uses the same structure with $E'_Y = 0.2126R' + 0.7152G' + 0.0722B'$ and divisors 1.8556 (Cb) and 1.5748 (Cr).

**Full range** (JPEG/JFIF, many webcams and OpenCV's `COLOR_BGR2YCrCb`): all components use 0–255; for 8-bit inputs in 0–255:

$$
Y' = 0.299R + 0.587G + 0.114B, \quad C_b = 128 + \frac{B - Y'}{1.772}, \quad C_r = 128 + \frac{R - Y'}{1.402}
$$

