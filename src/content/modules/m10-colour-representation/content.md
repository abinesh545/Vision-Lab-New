After the ISP ([Image Signal Processor & Demosaicing](/learn/isp-demosaicing)) a pixel is a small vector of numbers. *Which* numbers, in *which order*, with *which scaling* and *how many bytes* — that is digital colour representation. It is the source of a remarkable number of real-world bugs: swapped red and blue, washed-out or crushed video, slightly wrong grey values that break a threshold, and buffers that are 1.5 bytes per pixel when your code expected 3.

## RGB, BGR and channel order

### Engineering dossier: RGB representation

| Aspect | Detail |
|---|---|
| What is it? | A pixel stored as three numbers: red, green, blue intensities. |
| Why is it needed? | Displays emit RGB; most colour processing works in RGB. |
| Physical / mathematical principle | Additive colour mixing with defined primaries and white point (e.g. sRGB/BT.709). |
| Internal operation | Interleaved bytes R,G,B (or B,G,R) per pixel, row after row. |
| Hardware involved | Camera ISP output, frame buffers, displays. |
| Algorithms / protocols | PFNC `RGB8`, `BGR8`, `RGB16`; OpenCV `Mat` CV_8UC3 (BGR). |
| Input representation | Demosaiced, colour-corrected values. |
| Output representation | 3 samples/px: RGB24 = 3 B/px, RGB48 = 6 B/px. |
| Interface to next component | Algorithms, encoders (JPEG/PNG), display. |
| Key engineering parameters | Channel order, bit depth, colour space, linear vs gamma-encoded. |
| Selection & configuration | Match `PixelFormat` to the library's expected order. |
| Common misconceptions | "RGB values are absolute colours." Only with a defined colour space. |
| Limitations | 3× the data of mono; channels highly correlated. |
| Troubleshooting | Blue faces / orange sky → R and B swapped. |
| Industrial use | Colour inspection, HMI display, recording. |

| Name | Bytes per pixel | Memory order (byte 0, 1, 2, …) | Common users |
|---|---|---|---|
| RGB24 / PFNC `RGB8` | 3 | R G B | Most cameras, PIL/Pillow, browsers (with A) |
| BGR24 / PFNC `BGR8` | 3 | B G R | OpenCV default, Windows DIB/BMP |
| RGBA32 / `RGBa8` | 4 | R G B A | Browser `ImageData`, GPU textures |
| BGRA32 | 4 | B G R A | Windows GDI, many GPU swap chains |
| RGB48 / PFNC `RGB16` | 6 | R(lo,hi) G(lo,hi) B(lo,hi) | 16-bit TIFF, scientific |

> [!WARNING] OpenCV is BGR
> `cv::imread` returns BGR, and `cvtColor(..., COLOR_BGR2GRAY)` assumes BGR order. Feeding an `RGB8` camera buffer straight into OpenCV swaps red and blue — invisible on grey test charts, obvious on faces, and silently wrong in colour classification. Either request `BGR8` from the camera or convert with `COLOR_RGB2BGR`.

> [!NOTE] "Packed" RGB words
> Some APIs describe a pixel as a 32-bit integer, e.g. `0xAARRGGBB`. On a little-endian CPU the bytes in memory are then **B, G, R, A** — the reverse of the name. Always distinguish *byte order in memory* from *bit order in a word*.

## Grayscale and binary images

**Grayscale** (`Mono8`, `Mono16`) stores one intensity per pixel. It may come from a monochrome sensor (a direct measurement) or be *computed* from RGB (a weighted sum, see below).

**Binary images** have two levels: object/background. In memory they are usually stored as 8-bit 0/255 (OpenCV convention for masks) or 0/1, and only occasionally bit-packed (1 bit/px, 8 pixels per byte — e.g. some TIFF and PBM files). Binary images result from thresholding, so they inherit any bias from the grey-level representation used to threshold.

> [!CALCULATED] Memory for a 1920 × 1080 image
> Pixels: $1920 \times 1080 = 2{,}073{,}600$.
> * Binary, bit-packed: 2,073,600 / 8 = 259,200 B.
> * Binary or gray, 8-bit: 2,073,600 B.
> * RGB24: 6,220,800 B. RGBA32: 8,294,400 B. RGB48: 12,441,600 B.

## Luma vs luminance

These words are often used interchangeably — they are not the same:

| Term | Symbol | Computed from | Meaning |
|---|---|---|---|
| **Luminance** | $Y$ | **Linear** RGB | Photometric quantity proportional to light (CIE Y) |
| **Luma** | $Y'$ | **Gamma-encoded** R'G'B' | Video/engineering approximation of brightness |

The prime (′) marks gamma-encoded quantities. BT.601 and BT.709 define luma $Y'$ from $R'G'B'$. Applying the weights to gamma-encoded values is *not* the same as computing luminance and then encoding it — the results differ, most visibly for saturated colours.

## RGB to grayscale

| Standard | Weights $w_R,\ w_G,\ w_B$ | Origin |
|---|---|---|
| ITU-R BT.601 | 0.299, 0.587, 0.114 | Standard-definition TV; OpenCV `COLOR_BGR2GRAY`, JPEG/JFIF |
| ITU-R BT.709 | 0.2126, 0.7152, 0.0722 | HDTV; matches sRGB primaries (luminance of linear sRGB) |
| Simple average | 1/3, 1/3, 1/3 | Not perceptual; sometimes used for speed |
| Single channel | e.g. G only | Fast, no mixing; on a Bayer camera uses only measured G after demosaic |

$$
Y'_{601} = 0.299R' + 0.587G' + 0.114B', \qquad Y_{709} = 0.2126R + 0.7152G + 0.0722B
$$

Both sets sum to exactly 1, so white maps to white and grey stays grey.

