## Troubleshooting USB cameras

### SuperSpeed falling back to High-Speed

When the SuperSpeed link training fails, the device enumerates on the USB 2.0 pair that is still connected. The camera "works", but at a fraction of its speed.

| Cause | Mechanism | Diagnostic |
|---|---|---|
| Cable (length, quality, damage) | Insertion loss or reflections exceed the receiver's equalisation range; training fails | Replace with a short certified cable; check the negotiated speed |
| Type-C orientation | One SS pair set or the mux path is damaged | Flip the plug; if the speed changes, the hardware path is faulty |
| USB 2.0-only cable or extension | SS pairs simply missing | Check the cable spec; Type-C "charging cables" are often USB 2.0 only |
| Front-panel port / internal header cable | Poor internal wiring | Use a rear port directly on the motherboard or an add-in card |
| Hub | Hub is USB 2.0, or its re-driver is marginal | Connect directly |
| Connector wear / poor retention | Intermittent SS contacts | Use screw-locking cables; strain relief |
| EMI | Motor drives, welding, servo cables nearby | Route away, use shielded/ferrite cables, optical cables |

> [!TIP] Check the link speed first
> Windows: Device Manager → *View* → *Devices by connection* (or USB Device Tree Viewer). Linux: `lsusb -t` shows `5000M` (Gen 1), `10000M` (Gen 2) or `480M` (High-Speed). Many camera SDKs expose a `DeviceLinkSpeed` feature. Never debug frame rates before confirming the link speed.

### Bandwidth problems

- **Required vs available**: compute $W \times H \times \text{bytes/px} \times \text{fps}$ and compare with ~380 MB/s for Gen 1. Leave 20–30 % margin.
- **Shared controller**: two cameras on one xHC. Use separate controllers or throttle each camera with `DeviceLinkThroughputLimit`.
- **Host buffering**: too few buffers lead to frame drops while the application processes. Increase the buffer count or the SDK's stream buffer size.
- **CPU power saving**: aggressive C-states and USB selective suspend can cause latency spikes. Use a high-performance power plan and disable USB selective suspend for the camera.

### Power problems

- A USB 3 port provides 900 mA at 5 V by default (4.5 W), and a voltage drop over a long thin cable can push the camera into brown-out. Symptoms are random disconnects, especially when the sensor starts streaming (current step).
- Bus-powered hubs cannot power cameras reliably. Use powered hubs only if the vendor approves them, or better, direct connections.
- Some cameras offer an auxiliary power input through the I/O connector.

## Industrial use

USB3 Vision is ideal when the PC is within a few metres, one to four cameras are needed, and cost and simplicity matter: lab metrology, benchtop inspection, compact machines and OEM devices. For longer distances, many cameras or hard real-time multi-camera synchronisation, GigE Vision, CoaXPress or Camera Link are usually better (see [the interface comparison](/learn/gige-interfaces)). Active optical USB 3 cables extend reach to tens of metres but need careful power planning, because they do not carry enough VBUS current to power a camera over long fibre runs without a hybrid or external supply.

## Summary

- Connector shape, signalling rate and power capability are independent. "USB 3" alone is ambiguous; USB-IF now recommends consumer names such as "USB 5Gbps".
- USB 2.0 uses one half-duplex differential pair with NRZI and bit stuffing. SuperSpeed adds dedicated TX and RX pairs (dual-simplex) with 8b/10b (Gen 1) or 128b/132b (Gen 2) plus LFSR scrambling.
- Electrons drift at fractions of a millimetre per second. The signal is an electromagnetic wave at ~0.6–0.75 c guided by a 90 Ω differential transmission line.
- The PHY makes the analogue-to-bit decision using equalisation (de-emphasis, CTLE, DFE) and clock-and-data recovery. There is no clock wire.
- 5 Gbit/s × 0.8 = 4 Gbit/s = 500 MB/s ceiling; practical USB3 Vision ≈ 350–420 MB/s.
- Link-layer CRCs (CRC-16 headers, CRC-32 payloads) with LGOOD/LBAD retry make bulk transfers reliable but not time-guaranteed.
- xHCI controllers DMA payload into host RAM via TRBs on transfer rings; drivers only see completed buffers.
- USB3 Vision adds GenCP control and leader/payload/trailer streaming on bulk endpoints; GenTL SDKs deliver the buffers.
- Most field problems are fallback to High-Speed (cable, port, hub, orientation), shared controllers, or power.

## Revision questions

1. Name three independent properties that "USB 3" on a datasheet might refer to.
2. Which pins does USB 3 Standard-A add to USB 2.0, and what does each do?
3. How does a Type-C host detect plug orientation and current capability?
4. Compute the drift velocity of electrons for 0.5 A in a 0.205 mm² copper wire, and the signal delay of 3 m of cable at 0.67 c.
5. Why does differential signalling reject common-mode noise?
6. Explain NRZI and bit stuffing. What happens after six consecutive 1s?
7. What is running disparity in 8b/10b, and why does an AC-coupled link need it?
8. Why does scrambling reduce EMI?
9. Derive the 500 MB/s ceiling of USB 5Gbps and explain why practical throughput is lower.
10. Which CRCs protect SuperSpeed headers and data payloads, and which layer performs retries?
11. Describe the role of TRBs, transfer rings, doorbells and the event ring in xHCI.
12. List every step from the cable to the application buffer, and mark where analogue becomes digital and where hardware hands over to software.
13. A camera runs at 480 Mbit/s in one Type-C orientation and at 5 Gbit/s in the other. What do you conclude?
