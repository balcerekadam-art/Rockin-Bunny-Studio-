# Rockin’ Bunny Studio

An original, browser-based real-time guitar and bass audio studio for iPad, built for the Behringer UMC22 and other audio interfaces.

## v0.1.0 — OPERATION 001: FIRST SIGNAL

This initial field-test build is a clean, mono monitoring path, not an amplifier simulator yet. Electric Guitar and Bass Guitar have independent saved input-channel, trim and master-volume settings. Everything runs locally in the browser; it does not record, transmit or store audio.

### Field test (iPad / UMC22)

1. Connect the UMC22 to the iPad via an appropriate USB adapter/cable, using powered USB if the interface needs it.
2. Connect your guitar or bass to the instrument input and headphones to the interface. Start with low headphone volume.
3. Open the published HTTPS GitHub Pages site in Safari. Press **Connect audio** and grant microphone access.
4. Select the interface if it appears in the device list. If the selection needs changing, disconnect first and reconnect after selecting it.
5. Pluck a string and verify the input level meter responds. Use Auto first; if it is silent, try channel 2 (the instrument input) when stereo capture is available. If Safari reports mono, the browser may not expose both hardware channels.
6. Disable direct monitor on the interface for the software monitoring test. Enable monitoring in the app, then raise volume slowly until audible.
7. Test both Guitar and Bass. Changing mode or input channel always mutes monitoring; manually enable it again. Each mode remembers its own settings.
8. Check for delay, noise, distortion, dropouts, unplug/reconnect behaviour and background/resume behaviour. Keep the interface gain below clipping.

The site reports sample rate, captured channel count and available browser latency estimates. It cannot guarantee the iPad's USB routing, force low-latency OS I/O, or measure true round-trip latency. A headset or hardware interface is the safest way to avoid acoustic feedback. The digital peak guard is not a guarantee of safe listening volume.

### Development

The initial app is dependency-free: HTML, CSS and Web Audio API. Host the repository root over HTTPS (GitHub Pages), or use localhost for development.

Future iterations: distinct guitar and bass amp models, virtual pedalboard, cabinet responses, tuner, presets, metronome, looper and recording.
