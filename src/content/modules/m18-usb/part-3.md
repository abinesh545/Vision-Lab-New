## PHY, SerDes, clock recovery and equalisation

### Engineering dossier: the SuperSpeed PHY

| Aspect | Detail |
|---|---|
| What is it? | The mixed-signal circuit that converts parallel digital words to a serial line waveform and back |
| Why is it needed? | Logic runs at hundreds of MHz on wide buses; the cable carries one bit at a time at GHz rates |
| Physical / mathematical principle | Transmission-line theory, frequency-dependent loss (skin effect, dielectric loss), phase-locked loops, sampling theory |
| Internal operation | TX: PLL bit clock → serialiser → de-emphasis driver. RX: CTLE (+ DFE) → clock-and-data recovery → deserialiser → symbol alignment |
| Hardware involved | Host controller / device controller PHY macro, reference oscillator, AC-coupling capacitors, ESD protection, re-drivers/retimers in hubs and long cables |
| Algorithms / protocols | LFPS (low-frequency periodic signalling) for wake-up and link training, TSEQ/TS1/TS2 training sequences, equaliser adaptation |
| Input representation | Parallel symbols (e.g. 10-bit 8b/10b symbols for Gen 1) |
| Output representation | Analogue differential waveform; on RX, recovered bits and clock |
| Interface to next component | PIPE-style parallel interface to the link layer |
| Key engineering parameters | Bit rate, jitter tolerance, insertion loss budget (dB at Nyquist), receiver sensitivity, BER target |
| Selection & configuration | Use certified cables; keep passive cable length short (USB 3 Gen 1 passive cables are commonly ≈ 3 m); use active/optical cables beyond |
| Common misconceptions | "Digital signals are either right or wrong". At 5–10 Gbit/s the PHY is an analogue receiver making probabilistic decisions |
| Limitations | Loss grows with frequency and length; Gen 2 (10 Gbit/s) has half the unit interval and a tighter channel budget |
| Troubleshooting | Link falls back to USB 2.0 or shows recoveries: suspect cable, connector, hub, front-panel wiring or orientation |
| Industrial use | Every USB3 Vision camera; active optical USB cables for 10–100 m runs |

### Why equalisation is needed

A copper cable is a **low-pass filter**: high-frequency components (fast edges) are attenuated more than low frequencies. A long run of identical bits followed by a single transition arrives smeared into its neighbours. This is **inter-symbol interference (ISI)**, and it closes the eye diagram.

- **TX de-emphasis**: the transmitter reduces the amplitude of bits that repeat the previous bit, so transitions are relatively stronger. It pre-compensates the channel's low-pass response.
- **CTLE (continuous-time linear equaliser)**: an analogue high-pass/peaking filter at the receiver that boosts high frequencies.
- **DFE (decision-feedback equaliser)**: subtracts the estimated ISI of already-decided previous bits from the current sample. It is used in higher-rate receivers such as Gen 2.

### Clock and data recovery (CDR) and PLLs

USB SuperSpeed does **not send a clock wire**. The receiver's CDR, a PLL-like loop, adjusts the phase of a local sampling clock so that it samples in the centre of each bit, using **the data transitions themselves** as timing information. This is why the line code must guarantee enough transitions. Without edges, the CDR drifts and bits are lost. The transmitter's PLL multiplies a reference oscillator (e.g. tens of MHz) to the 5 GHz or 10 GHz bit rate. USB 3 also uses **spread-spectrum clocking (SSC)**, a slow frequency modulation of the bit clock that reduces peak EMI. The CDR must track it.

## Encoding: from bytes to line symbols

### USB 2.0: NRZI, bit stuffing and SYNC

USB 2.0 uses **NRZI** (non-return-to-zero, inverted): a **0 bit is sent as a change of line state**, and a **1 bit as no change**.

```widget
diagram:m18-usb-encoding
```

- **Bit stuffing**: after **six consecutive 1s** the transmitter inserts a 0, forcing a transition so the receiver's clock recovery stays locked. The receiver removes it. Seven 1s in a row is an error (except in specific end-of-packet signalling at High-Speed).
- **SYNC field**: every packet starts with a SYNC pattern, a run of alternating transitions that lets the receiver lock its clock. It is 8 bits at Low/Full-Speed and 32 bits at High-Speed. A packet ends with an **EOP** (end-of-packet) signal.
- **Packet ID (PID)**: 4 bits plus their 4-bit complement for error checking.

### SuperSpeed Gen 1: 8b/10b

Every 8-bit byte is mapped to a **10-bit symbol** (the IBM 8b/10b code, also used in PCIe Gen 1/2, SATA, Gigabit Ethernet 1000BASE-X and CoaXPress):

- **DC balance**: each symbol has either five 1s and five 0s, or a 6/4 imbalance. The encoder tracks **running disparity** (RD) and picks the symbol variant that drives the cumulative imbalance back toward zero. This matters because SuperSpeed links are AC-coupled through capacitors, and a DC drift would shift the signal off the receiver's threshold.
- **Transition density**: the code guarantees no more than **5 identical bits in a row**, which keeps the CDR locked.
- **Control (K) symbols**: 12 extra code points not used for data mark framing. **K28.5** (`0011111010` for RD−, `1100000101` for RD+) contains a unique "comma" bit sequence that cannot appear across data symbol boundaries. The receiver uses it for **symbol alignment**, i.e. to find where 10-bit symbols start in the serial stream.
- **Cost**: 10 line bits per 8 data bits, an **80 % efficiency**.

### SuperSpeed Gen 2: 128b/132b

Each 128-bit block gets a **4-bit block header** that marks it as data or control. Efficiency is 128/132 ≈ **96.97 %**. DC balance and transition density then rely on **scrambling** rather than code-word design.

### Scrambling

A **linear-feedback shift register (LFSR)** generates a pseudo-random sequence that is XORed with the data at the transmitter. The receiver runs an identical LFSR and XORs again to recover the data. The purpose is **spectral**: repetitive data (an all-black image, idle fill) would otherwise concentrate energy at a few frequencies and cause EMI peaks. Scrambling spreads that energy across the spectrum. In Gen 1 the scrambler acts on the data before 8b/10b encoding (K-symbols are not scrambled); in Gen 2, scrambling is what provides randomness for the 128b/132b blocks.
