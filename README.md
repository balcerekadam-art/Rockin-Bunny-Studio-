# Rockin’ Bunny Studio

An original, browser-based real-time guitar and bass audio studio for iPad, built for the Behringer UMC22 and other audio interfaces.

## v0.8.3 — MOBILE RECORDING CLICK

The mobile recording-click switch and click-volume slider now control count-in, free-loop capture and overdub timing independently of the headphone backing-track guide. The guide still prevents recorded backing loops from playing during capture unless explicitly enabled. With recording click on, the metronome stays audible even with the guide off; with recording click off and guide off, capture is silent. The click is not digitally mixed into the take, but a phone microphone can pick up clicks played through its own speaker; use headphones or follow the silent beat lights when a clean take is needed. The microphone release/listen mode remains unchanged. Live audio mode is unaffected.

## v0.8.2 — MOBILE LISTEN MODE

- Listen (mic off) genuinely releases microphone capture: stops the MediaStream tracks and disconnects the microphone source, but keeps the audio context, worklet, six loops, originals, processed versions and WAV preparations. It restarts the existing loop with playback enabled.
- Release microphone / Enable microphone also allows independent manual switching. Re-enabling requests the microphone again and reconnects only its input to the existing session; it does not recreate or erase the looper. Recording is disabled until the microphone is enabled. If capture is interrupted, incomplete recording is cancelled but completed loops remain.
- If the browser supports the Audio Session API, request play-and-record while recording and playback after releasing the mic, restoring auto on disconnect. The OS controls the actual speaker/earpiece/headphone routing; iPhone field testing is required.
- The mobile playback volume is mirrored into the loop panel (up to 0 dB); the bounded quiet-take boost remains unchanged. Test speaker works with the microphone either active or released, making an A/B comparison possible. Live studio/UMC22 path remains unchanged.

## v0.8.1 — MOBILE PLAYBACK FIX

Mobile microphone connection now starts playback output enabled (default −6 dB, saved independently of live instrument levels). Live microphone signal still never reaches the speakers; playback is suppressed during capture by default unless the headphone guide is enabled. The looper adds Hear recording, which enables output and restarts the finished loop, and Test speaker, a brief bounded tone to verify output routing. Diagnostics distinguish microphone peak, selected recorded-take peak, loop output and post-master phone output. Quiet microphone takes receive optional capped playback boost (up to 8×); recorded dry PCM and isolated track exports are unchanged; mix exports reflect the playback gain. If the take is almost silent, the UI recommends recording close to the microphone rather than claiming success. The live UMC22 path and its saved levels remain unchanged. Actual iPhone playback and OS routing require testing.

## v0.8.0 — OPERATION 008: CREATE ON THE RUN

Select Create on the Run (microphone sketchpad) at the top, then Connect microphone. The system-default phone microphone is used with mono input (or manually select another available input); processing settings are not applied to capture. The microphone is never connected to live playback. The six-track looper supports free and timed recording, 30-second limit per loop on mobile. Timed configurations longer than 30 seconds must use fewer bars or a faster tempo. The beat lights are the default recording guide; speaker click and backing loops are suppressed during capture to reduce bleed. Enable Headphone guide only with headphones if you need audible backing or a count-in. Playback is enabled separately.

Select a completed track, choose your guitar/bass amp, cabinet and pedal settings, then Apply amp & pedals. A copy of the original dry take is rendered in a separate OfflineAudioContext with an original offline monophonic octave divider, compressor, drive pedals, amplifier, cabinet, chorus, delay and finite convolution reverb. The processed version replaces only the selected playback track, preserving the original in memory. Rendering pauses loop playback; after it is ready, tap Play and enable playback. Reapply settings from the original, or Restore dry take. Delay/reverb tails are trimmed to the exact loop length. Octave tracking from microphone audio is approximate and intended for single notes.

Export either an individual processed track, the original dry take (check Export original dry take), or the loop mix as a local WAV file. Recordings remain in memory; save before reloading or disconnecting. No server audio storage, no background recording. Live performance recorder is hidden in mobile mode. Disconnect before switching between live studio and mobile sketchpad. An unplugged electric guitar/bass produces only a quiet acoustic string sound that the phone microphone can capture, not a pickup-level signal; the mobile mode is an idea sketchpad rather than a replacement for the UMC22. Actual mobile browser capture, rendering, sound quality and download require field testing.

## v0.7.2 — PRACTICE METRONOME

- Independent metronome: connect audio, enable monitoring and press Start click. Choose 40–220 BPM in 4/4, with accented first beat and four visual beat lamps. Use tempo in looper copies the practice BPM before the first loop. Practice works without creating a loop (including with existing loops paused); starting loop recording or playback automatically stops practice so clocks cannot overlap.
- Shared click volume: 0–100%, default 50%, mirrored between practice and loop-station controls, remembered locally. Louder and slightly longer click pulse, with bounded peak level and brief attack. Master monitoring volume still controls overall output. Practice, count-in, recording and playback all use the same adjustable click level. Individual loops and loop-mix WAVs still exclude the click.
- Reverb footswitch is again the final item in its pedal card, matching the other switches. The finite-tail reverb DSP is unchanged.

## v0.7.1 — OPERATION 007: FIELD TEST FIXES

- Clear and Clear all use an in-page two-tap confirmation (four seconds), avoiding the native confirmation dialog that may interrupt iPad audio. They send only a looper command; no stream, context or monitoring changes.
- Recording click now applies to both free and timed recording, count-in and overdubs; a separate playback click can be enabled independently. Both may be toggled during playback or recording. Tempo remains fixed for the session until all loops are cleared. Free loops retain their exact recorded length, so the click grid may restart mid-bar at the loop boundary.
- Four beat LEDs, accented first beat, red recording LEDs, and current bar/beat text use the worklet sample clock state. Count-in has its own display; timed loops show current/total bars. Click is excluded from all isolated loop tracks and loop-mix WAVs; live performance WAV includes the audible click.
- Reverb now uses a generated finite convolution room response, with no recirculating feedback delays. Wet output is bounded and the dry branch remains direct. Existing reverb enable flags are reset once; decay/mix and other pedal settings preserved. If convolution is unavailable, the pedal is bypassed. Actual chirp cause and resolution require a low-volume iPad/interface field test; mute immediately if the tone returns.

## v0.7.0 — OPERATION 007: SESSION RECORDER

- The experimental band assistant is parked: hidden, not connected to the active graph, and its worklet processing is disabled. Its implementation and tests are retained for redesign.
- Loop station: choose Free or Hands-free / timed before the first track. Timed mode uses a 4/4 tempo, 1–8 bars, an optional 1–2 bar audible count-in and automatic sample-clock finish. Subsequent tracks are quantised to one cycle. Timing is locked while a loop exists. The optional click is not recorded into individual loops.
- Keyboard controls: Space = record/finish selected track (cancel if timed or armed), Left/Right = select track, Enter = play/pause, R = start/stop performance recording, Escape = emergency monitor mute. Learn Key remaps each action to a keyboard or compatible keyboard-emulating footswitch; keep the page foregrounded and avoid text-field focus. No claim of native MIDI support.
- Session recorder: prepare a mono PCM16 WAV from an isolated processed loop or a mix of unmuted tracks at their current levels, then explicitly save it to the device. Mix peaks above full scale are scaled down. Performance recording captures the live processed instrument plus loop playback before monitor volume (including audible click); up to five minutes per take. Start/stop then save the WAV. Audio is held in session memory only; no upload or permanent site storage. Save before closing/reloading. Prepared WAVs remain available until the page closes or a new file replaces them.
- Performance mode remains the low-delay setting; disconnecting the band path removes its active work. Actual round-trip latency and physical footswitch compatibility require testing with the iPad/interface.

## Archived v0.6.0 — OPERATION 006: ADAPTIVE DRUMMER (disabled in v0.7.0)

Teach a rhythm separately for Intro, Verse, Chorus, Bridge or Outro. Connect audio, select the section and press Teach. Play distinct notes or muted strums for a few bars, then press Finish teaching (15-second automatic limit). A dry selected-input tap detects note attacks using fast/slow envelope thresholds and refractory timing, estimates a tempo on a sixteenth-note grid, and quantises attacks into an original kick pattern. If a loop already locks the tempo, the inferred pattern follows that tempo instead. Start drums to audition; Forget clears the selected section's learned kick pattern.

The learning engine is experimental: input strength, playing articulation and tempo ambiguity can affect results. It does not recognise chords or reconstruct the played melody, and does not generate bass accompaniment. Learned patterns are session-only. The drum/loop playback path cannot feed into the learning input or the loop record input. All processing is local.

## v0.5.0 — OPERATION 005: DRUM BUNNY

Original 4/4 drum accompaniment with a procedural synthesised kit (kick, snare, hi-hat, open hat, tom and crash), five original genre-style groove generators, intro/verse/chorus/bridge/outro sections, bar-boundary section changes, automatic and requested fills, tempo and tap tempo, intensity and independent drum level.

The drum generator runs on the looper AudioWorklet's sample clock, outside the live instrument processing chain. With sync on, start drums first and record an empty track: it waits for the next bar and captures exactly the selected 1, 2, 4 or 8 bars. Additional tracks record one shared loop cycle. With an existing loop, the BPM is derived from its length and chosen bar count; loop pause also pauses synchronised drums. Turn sync off for independent operation. Drum playback never enters the loop record input.

This is the initial manual band-companion mode. Instrument rhythm learning was added in v0.6.0; automatic chord/bass accompaniment remains a future addition. Drum timbres and groove quality are first-generation and need real iPad listening tests.

## v0.4.0 — OPERATION 004: LOOP STATION

Six synchronised mono audio loop tracks, recorded from the processed live instrument after pedals and amplifier, before the master volume. The playback mixer is entirely separate from the record input, so layers do not re-record one another. The first track records a loop between 0.25 and 60 seconds; subsequent empty tracks arm and start at the next loop boundary, recording exactly one full cycle. Every track has its own level, mute and clear controls; the station has play/pause, restart and clear-all. All playback is subject to the master monitor mute and peak guard.

Loops exist only in the current connected audio session; disconnecting or refreshing clears them. There is no file export or persistent audio storage in this version. All looping takes place locally in an AudioWorklet and the live signal path does not go through the looper. If the worklet is unsupported or fails, the live amp/pedal path remains available. The shared clock and routing tests pass in Node; live timing and performance need a real iPad field test.

## v0.3.0 — OPERATION 003: STOMPBOX

Seven independently switchable pedals, with separate saved guitar and bass settings:
- Compressor: threshold and ratio.
- Octaver: octave mix and −2 octave blend; original monophonic divider using an AudioWorklet, after low-pass fundamental filtering. Play clean single notes; polyphonic tracking is not supported. If the browser does not support the worklet, the pedal is unavailable and the dry signal remains intact.
- Overdrive and Distortion: drive and tone.
- Chorus: rate, depth and mix.
- Delay: time, feedback and mix.
- Reverb: decay and mix, using a lightweight parallel feedback room.

Signal order: input trim → compressor → octaver → overdrive → distortion → amp/cabinet → chorus → delay → reverb → peak guard → master.

Pedals start bypassed for each instrument. Dry paths avoid effect delay lines; enabling the compressor may add lookahead latency, and the octave divider may require one or more periods to lock onto a note. Performance mode also disables oversampling on the drive pedals. Studio mode restores 2× oversampling. Audio is still entirely local.

Run `node test-smoke.cjs` to check the mocked graph and the octave divider against a fixed synthetic test signal. Field-test all effects in Safari; the tests do not establish hardware latency, subjective tone quality, or live tracking.

## v0.2.1 — Performance / Studio

Performance is the default processing quality and runs the amp waveshaper without oversampling. Studio restores the v0.2.0 2× oversampling to reduce distortion aliasing. Both retain identical amp, tone and cabinet settings. Switching quality mutes monitoring; re-enable it to compare. Preference is saved locally. This may reduce the amp-specific processing delay, but neither option changes Safari/iPad's audio input and output buffers. Actual listening tests are needed to judge latency and sound quality.

## v0.2.0 — OPERATION 002: VALVE

Six original real-time amplifier models:

| Electric guitar | Bass guitar |
| --- | --- |
| Field Clean | Deep Clean |
| Iron Crunch | Valve Growl |
| Blackout | Iron Bass |

Each instrument remembers its selected model, drive, three-band tone controls, cabinet voicing and amp bypass state independently of the hardware input settings. Select a model, enable monitoring at a low headphone level and adjust drive and bass/mid/treble. Model changes mute monitoring; re-enable it to audition. The default bypass preserves the First Signal clean monitoring path. Bass amps include a parallel clean low-frequency path.

The models use Web Audio filters, gain staging, asymmetric static saturation and a safety peak guard. Cabinet choices are approximate filter voicings (not measured IRs or physically accurate simulations). Amp algorithms are independent original designs, not reproductions of commercial amplifier circuits.

Run the dependency-free mocked logic tests with `node test-smoke.cjs`. Real iPad audio sound quality, latency and responsiveness must be field-tested.

## v0.1.1 — Visual identity

Olive military green, piano black, chrome and vintage typewriter typography.

## v0.1.0 — OPERATION 001: FIRST SIGNAL

The initial field-test build introduced a clean mono monitoring path. Electric Guitar and Bass Guitar have independent saved input-channel, trim and master-volume settings. Everything runs locally in the browser; it does not record, transmit or store audio.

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

Future iterations: more sophisticated amp modelling, expanded pedalboard and routing, measured/user-supplied cabinet impulse responses, tuner, presets, metronome, loop export and recording.
