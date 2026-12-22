## Case study: Intel RealSense Vision Processor D4

The Intel RealSense D400 family (D415, D435, D455, D405 …) is a useful case study because Intel publishes an unusually detailed **design-in datasheet**. This lets us see a real camera's hardware partition: imagers, a dedicated stereo ASIC, a flash, a clock, USB and power. RealSense cameras are depth cameras, not GenICam machine-vision cameras, but the hardware principles are the same.

### What Intel states (verified)

> [!VERIFIED] Intel RealSense D400 Series Datasheet, document 337029-017
> - "The primary function of Vision Processor D4 is to perform depth stereo vision processing." It "communicates to the host processor through USB2.0/USB 3.1 Gen 1 or MIPI and receives sensor data from the stereo depth module."
> - Listed D4 features: 28 nm CMOS process; 5 MIPI camera ports, each lane up to 750 Mbps; USB 2.0/USB 3.1 Gen 1 or MIPI host interface; **image rectification for camera optics and alignment compensation**; IR projector (laser) controls; SPI for external flash; integrated I²C ports; GPIO; active power gating.
> - System components: a **24 MHz clock source** for the D4, and **16 Mb SPI serial flash** for firmware storage.
> - "The left and right imagers capture the scene and send imager data to the depth imaging (vision) processor, which calculates depth values for each pixel in the image by correlating points on the left image to the right image."
> - D405 uses the D401 depth module and the Vision Processor D4 Board V4. Its stereo imagers are OmniVision **OV9782**, 1280 × 800, global shutter, MIPI CSI-2 2 lanes, with an IR-cut filter. D401 "does not contain a dedicated RGB sensor"; the left depth sensor provides RGB data to a discrete colour ISP.
>
> Source: [D400 Series Datasheet (PDF)](https://www.realsenseai.com/wp-content/uploads/2023/10/Intel-RealSense-D400-Series-Datasheet-September-2023.pdf), §2.3, §3.1, §3.3.1, Tables 2-1, 3-1, 3-15, 3-20.

```widget
diagram:m17-realsense-d4
```

### What Intel-authored research says about the matching algorithm

Intel authors (Keselman, Woodfill, Grunnet-Jepsen, Bhowmik) describe the D4's predecessor and its evolution in *Intel RealSense Stereoscopic Depth Cameras* (CVPR 2017 workshop, [arXiv:1705.05548](https://arxiv.org/abs/1705.05548)):

> [!VERIFIED] Keselman et al., 2017
> - The earlier R200 processor used a **Census cost function**: "After performing a local 7x7 Census transform, a 64 disparity search is performed, with a 7x7 box filter to aggregate costs. The best-fit candidate is selected, a subpixel refinement step is performed", followed by filters that mask out bad matches.
> - For the D4: its matching algorithm "is a configurable superset of the method used on the R200". It moves "past local-only matching" using techniques such as **semi-global matching** and edge-preserving accumulation filters. The cost function is "expanded beyond simple Census correlation", and there is "a corresponding increase in disparity search range".
> - Undistortion and rectification of the left-right pair are done in hardware.

Intel's tuning guide states that "the RealSense Camera can search a 126 disparity range", which is why the minimum distance $Z_{min} \approx f_{px} B / 126$ depends on resolution ([Intel BKM for Tuning D400 Cameras, webinar slides](https://www.realsenseai.com/wp-content/uploads/2020/03/BKM-For-Tuning-D435-and-D415-Cameras-Webinar_Rev3.pdf)).

### Data flow through a D405 (verified elements + model)

1. Both OV9782 imagers expose simultaneously (global shutter) and stream RAW10 over 2-lane CSI-2 into two of the D4's MIPI ports. *(verified: sensor, lanes, ports)*
2. The D4 rectifies both images using factory calibration so that epipolar lines become image rows. *(verified: "image rectification")*
3. The matching engine computes, per left-image pixel, a cost over up to 126 disparity candidates, aggregates it, picks the best and refines to subpixel. *(verified at the feature level; the internal pipeline structure is a model)*
4. Disparity is converted to depth (`Z16` 16-bit depth stream in "depth units"), using the left imager as reference. This leaves an **invalid depth band** at the left edge. *(verified: datasheet §4.5)*
5. In parallel, the left imager's data pass through a colour ISP to produce an RGB stream. *(verified)*
6. Streams go to the host as **UVC** video over USB 3.1 Gen 1 ("Depth and Color are mapped to the same UVC interface"), and the host's librealsense SDK turns depth into point clouds. *(verified: datasheet Table 4-4 note)*

> [!MODEL] What is NOT public
> Intel does not publish the D4's internal block diagram, its memory architecture (line buffers vs frame buffer), its exact cost function mix or the number of parallel disparity units. Diagrams that show such blocks, including ours, are **educational models**. The Keselman paper notes the R200 processor was "causal and has minimal latency between data input and depth output; on the order of tens of scan-lines", which suggests a streaming line-buffer architecture rather than a full frame buffer. Whether the D4 is identical in this respect is not stated.

> [!WARNING] Connector discrepancy to check
> Datasheet 337029-017 §3.7.6 documents a **USB Micro-B (USB 3)** receptacle for the D405. Some third-party listings describe a USB-C connector. Check the physical unit and the current datasheet revision before designing a cable harness.

### Why an ASIC instead of an FPGA or GPU?

Census/SGM-style stereo at 1280 × 720 × 90 fps over 126 disparities means evaluating on the order of 10¹⁰ matching costs per second (1280 × 720 × 90 × 126 ≈ 1.05 × 10¹⁰, a CALCULATED estimate before aggregation). A dedicated ASIC does this inside a camera powered from a single USB port (default USB 3 VBUS budget 4.5 W; see the datasheet's power tables for actual figures). This is the classic ASIC trade: the algorithm is fixed, but the efficiency is unbeatable. You tune it through presets and parameters, not code. The stereo theory is treated in [the stereo vision module](/learn/stereo-vision).
