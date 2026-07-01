// Piano Synth Engine using Tone.js
// Provides realistic-sounding piano audio playback

class PianoSynth {
    constructor() {
        this.synth = null;
        this.initialized = false;
    }

    async init() {
        if (this.initialized) return;

        // Create a polyphonic synth with piano-like characteristics
        this.synth = new Tone.PolySynth(Tone.Synth, {
            maxPolyphony: 8,
            oscillator: { type: 'triangle' },
            envelope: {
                attack: 0.005,
                decay: 0.3,
                sustain: 0.1,
                release: 1.5
            }
        }).toDestination();

        // Add reverb for a more natural sound
        this.reverb = new Tone.Reverb({
            decay: 2,
            wet: 0.15
        }).toDestination();

        this.synth.connect(this.reverb);

        await Tone.start();
        this.initialized = true;
    }

    /**
     * Play a single note
     * @param {number} noteNumber - MIDI note number (48-84)
     * @param {string} duration - Tone.js duration string (e.g., '4n', '8n')
     * @param {number} time - When to play (Tone.Transport time)
     * @param {number} velocity - 0-1
     */
    playNote(noteNumber, duration = '4n', time = 0, velocity = 0.7) {
        if (!this.initialized) return;
        const noteName = noteNumberToName(noteNumber);
        this.synth.triggerAttackRelease(noteName, duration, time, velocity);
    }

    /**
     * Play a sequence of notes from parsed MIDI data
     * @param {MidiSong} song
     */
    async playSong(song) {
        if (!this.initialized) await this.init();

        const notes = song.notes;
        if (notes.length === 0) return;

        // Calculate note duration mapping from ticks
        const tickToBeats = 1 / song.header.timeDivision;
        const beatToSeconds = 60 / song.tempo.bpm;
        const tickToSeconds = tickToBeats * beatToSeconds;

        Tone.Transport.cancel();
        Tone.Transport.start();

        for (const note of notes) {
            const start = note.startTime * tickToSeconds;
            const dur = note.duration * tickToSeconds;
            const duration = this.durationFromSeconds(dur);
            const velocity = note.velocity / 127;

            this.playNote(note.note, duration, start, velocity);
        }

        // Stop after the last note
        const lastNote = notes[notes.length - 1];
        const endTime = lastNote.endTime * tickToSeconds + 1;
        setTimeout(() => Tone.Transport.stop(), endTime * 1000);

        return {
            stop: () => Tone.Transport.stop(),
            duration: endTime
        };
    }

    /**
     * Convert seconds to nearest Tone.js duration string
     */
    durationFromSeconds(seconds) {
        if (seconds >= 2) return '1n';
        if (seconds >= 1) return '2n';
        if (seconds >= 0.5) return '4n';
        if (seconds >= 0.25) return '8n';
        if (seconds >= 0.125) return '16n';
        return '32n';
    }

    /**
     * Play a single note for feedback (correct/wrong)
     */
    playFeedback(correct) {
        if (!this.initialized) return;
        const synth = new Tone.Synth().toDestination();
        if (correct) {
            synth.triggerAttackRelease('E5', '8n');
            setTimeout(() => synth.triggerAttackRelease('G5', '8n'), 100);
        } else {
            synth.triggerAttackRelease('A2', '8n');
        }
    }

    dispose() {
        if (this.synth) {
            this.synth.dispose();
            this.synth = null;
        }
        if (this.reverb) {
            this.reverb.dispose();
            this.reverb = null;
        }
        this.initialized = false;
    }
}
