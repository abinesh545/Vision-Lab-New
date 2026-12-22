## Troubleshooting camera hardware

| Symptom | Likely hardware cause | Checks |
|---|---|---|
| Camera not found after power-up | Power budget (USB port, PoE class), firmware boot failure, flash corruption | Status LED codes, a powered hub or PoE injector, the vendor's recovery/update tool |
| Frames dropped at high fps, but only in bursts | Frame buffer full: link slower than sensor | Compare sensor fps with link throughput; reduce ROI or fps; enable `DeviceLinkThroughputLimit` |
| Horizontal banding / row noise | Power-supply ripple into the sensor analogue rails; ground loops | Different supply, isolated I/O wiring, shielded cables, check for PWM lighting interference |
| Increasing hot pixels during the shift | Temperature rise | Log `DeviceTemperature`; improve heat sinking; shorten exposure; recalibrate defect map at operating temperature |
| Double or missing triggers | Debounce too short, noise on long cables, trigger overlap | `LineDebouncerTime`, scope the line, check trigger and exposure counters |
| Strobe out of sync with exposure | Wrong `LineSource`, opto-coupler delay, rolling shutter | Use `ExposureActive`, global shutter, or the sensor's "global reset" flash window |
| Image corrupted after firmware update | Incomplete flash write, mismatched FPGA/firmware/XML | Re-flash the full package; match SDK version |
| Settings revert after power cycle | Settings not saved to a user set | `UserSetSave` + `UserSetDefault` |

> [!TIP] Make the camera tell you what's wrong
> Industrial cameras expose diagnostics as GenICam features: temperatures, power source, link speed, error counters and event messages. Log them alongside the images; they turn a field failure into a diagnosis.

## Industrial use and selection checklist

1. **Sensor and optics** decide image quality. **Electronics** decide whether you can get that quality out reliably, at rate, in a hot cabinet.
2. Check the **buffer size** if your application has bursts (multi-shot inspection, HDR sequences).
3. Check the **I/O**: number of opto-isolated inputs and outputs, voltage levels, debounce/delay/timer features, PTP or action-command support.
4. Check the **power** path: PoE class vs switch capacity, USB port budget with long cables, aux power option.
5. Check **thermal** specs: maximum housing temperature, the need for heat sinks, operation in enclosures.
6. Check the **firmware** lifecycle: update tools, release notes, GenICam SFNC compliance.

## Summary

- An industrial camera is an embedded system: sensor (with on-chip ADCs) → receiver/processing in FPGA or SoC → DDR frame buffer → packetiser → USB/Ethernet controller + PHY, all under firmware control.
- FPGAs dominate high-performance camera cores. SoCs dominate embedded cameras. MCUs handle housekeeping. ASICs such as the Intel D4 hard-wire specific algorithms (stereo depth) at very low power.
- Flash holds bitstream, firmware, the GenICam XML, calibration and user sets. DDR buffers frames to decouple sensor bursts from link throughput.
- Clocks come from a few crystals multiplied by PLLs. "Pixel clock" is different at each stage of the pipeline.
- Trigger inputs are opto-isolated and go through debounce and delay logic; strobes are driven from exposure-active signals.
- I²C/SPI configure the sensor; MIPI CSI-2 (ports = logical links, lanes = physical pairs/trios) carries pixels on embedded boards.
- Power design is also noise design: sensor analogue rails need clean LDOs. Heat raises dark current and drifts mechanics.
- The RealSense D4 (verified from Intel's datasheet) is a 28 nm stereo ASIC with 5 MIPI ports (750 Mbps per lane), hardware rectification, SPI flash, I²C, GPIO and a USB 3.1 Gen 1 or MIPI host link. Its matching is a configurable superset of Census-based matching with SGM-style aggregation per Intel's authors.

## Revision questions

1. List the six jobs every industrial camera must perform and name the hardware block responsible for each.
2. Why does a camera need a DDR frame buffer if the sensor already reads out sequentially?
3. Explain the difference between an FPGA, an SoC and an ASIC in a camera, with one example role for each.
4. What is stored in camera flash memory, and why is the GenICam XML stored on the device?
5. Describe the path of a hardware trigger from the M8/M12 connector pin to the exposure start.
6. Why do many sensors apply a new exposure only from frame N+1 or N+2?
7. What is the difference between a MIPI CSI-2 port and a lane? How many wires does a 4-lane D-PHY port use?
8. Compute whether a 1280 × 800 RAW10 imager at 90 fps fits on two 750 Mbit/s lanes.
9. Why are sensor analogue rails powered from LDOs rather than directly from a buck converter?
10. Name three thermal effects on image quality or measurement accuracy.
11. What functions does Intel's datasheet attribute to Vision Processor D4, and which parts of its internal design are not public?
12. How does the 126-disparity search range relate to minimum depth distance?
