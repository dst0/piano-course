// MIDI Parser - Lightweight parser for standard MIDI files
// Parses .mid files (binary) and extracts note events, tempo, and metadata

// Note number to name mapping
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

function noteNumberToName(noteNumber) {
    const octave = Math.floor(noteNumber / 12) - 1;
    const name = NOTE_NAMES[noteNumber % 12];
    return name + octave;
}

function noteNameToNumber(name) {
    // e.g., "C4" -> 60, "A4" -> 69
    const match = name.match(/^([A-G]#?)(-?\d)$/);
    if (!match) return null;
    const [, note, octave] = match;
    const noteIndex = NOTE_NAMES.indexOf(note);
    if (noteIndex === -1) return null;
    return (parseInt(octave) + 1) * 12 + noteIndex;
}

class MidiParser {
    /**
     * Parse a MIDI file from an ArrayBuffer or Uint8Array
     * @param {ArrayBuffer|Uint8Array} data
     * @returns {MidiSong}
     */
    static parse(data) {
        const bytes = new Uint8Array(data);
        const parser = new MidiParser(bytes);
        return parser.parse();
    }

    /**
     * Parse a MIDI file from base64 string
     * @param {string} base64
     * @returns {MidiSong}
     */
    static parseBase64(base64) {
        const binary = atob(base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
        }
        return this.parse(bytes);
    }

    constructor(bytes) {
        this.bytes = bytes;
        this.pos = 0;
        this.runningStatus = 0;
    }

    parse() {
        const header = this.readHeader();
        const tracks = [];

        for (let i = 0; i < header.numTracks; i++) {
            tracks.push(this.readTrack());
        }

        return {
            header,
            tracks,
            notes: this.extractNotes(tracks),
            tempo: this.extractTempo(tracks),
            timeSignature: this.extractTimeSignature(tracks)
        };
    }

    readHeader() {
        const chunk = this.readString(4);
        if (chunk !== 'MThd') throw new Error('Not a valid MIDI file: expected MThd');

        const length = this.readUint32();
        const format = this.readUint16();
        const numTracks = this.readUint16();
        const timeDivision = this.readUint16();

        return { format, numTracks, timeDivision, length };
    }

    readTrack() {
        const chunk = this.readString(4);
        if (chunk !== 'TRK' && chunk !== 'MTrk') throw new Error(`Expected track chunk, got ${chunk}`);

        const length = this.readUint32();
        const end = this.pos + length;
        const events = [];

        while (this.pos < end) {
            const delta = this.readVarLen();
            const eventType = this.bytes[this.pos];

            if (eventType === 0xFF) {
                // Meta event
                this.pos++; // skip FF
                const type = this.readUint8();
                const len = this.readVarLen();
                const data = this.readBytes(len);
                events.push({ type: 'meta', metaType: type, delta, data, len });
            } else if (eventType === 0xF0 || eventType === 0xF7) {
                // SysEx event
                this.pos++;
                const len = this.readVarLen();
                const data = this.readBytes(len);
                events.push({ type: 'sysex', delta, data, len });
            } else if (eventType < 0x80) {
                // Running status: reuse the last status byte
                // The byte is the first data byte of the previous status
                const data = [eventType];
                if (this.runningStatus !== 0xA0 && this.runningStatus !== 0xD0) {
                    data.push(this.readUint8());
                }
                events.push({ type: 'midi', status: this.runningStatus, delta, data });
            } else {
                // MIDI event (note on, note off, etc.)
                this.pos++; // skip status byte
                this.runningStatus = eventType;
                let data = [];

                if ((eventType & 0xF0) !== 0xF0) {
                    if (this.pos < this.bytes.length) {
                        data.push(this.readUint8());
                        if (eventType !== 0xA0 && eventType !== 0xD0) {
                            data.push(this.readUint8());
                        }
                    }
                } else {
                    const len = this.readVarLen();
                    data = this.readBytes(len);
                }

                events.push({ type: 'midi', status: eventType, delta, data });
            }
        }

        return { events, length };
    }

    extractNotes(tracks) {
        const notes = [];
        let currentStatus = 0;

        for (const track of tracks) {
            for (const event of track.events) {
                if (event.type !== 'midi') continue;

                let status = event.status;
                if (status < 0x80) {
                    status = currentStatus;
                } else {
                    currentStatus = status;
                }

                const command = status & 0xF0;
                const channel = status & 0x0F;

                if (command === 0x90 && event.data.length >= 2) {
                    // Note On
                    const note = event.data[0];
                    const velocity = event.data[1];
                    if (velocity > 0) {
                        notes.push({
                            note,
                            velocity,
                            channel,
                            startTime: event.delta,
                            endTime: null,
                            type: 'on'
                        });
                    }
                } else if (command === 0x80 || (command === 0x90 && event.data.length >= 2 && event.data[1] === 0)) {
                    // Note Off
                    const note = event.data[0];
                    // Find matching Note On
                    const matchingNote = notes
                        .filter(n => n.note === note && n.endTime === null && n.channel === channel)
                        .pop();
                    if (matchingNote) {
                        matchingNote.endTime = event.delta;
                    }
                }
            }
        }

        // Sort by start time and calculate durations
        return notes
            .filter(n => n.endTime !== null)
            .map(n => ({
                note: n.note,
                velocity: n.velocity,
                startTime: n.startTime,
                endTime: n.endTime,
                duration: n.endTime - n.startTime
            }))
            .sort((a, b) => a.startTime - b.startTime);
    }

    extractTempo(tracks) {
        // Default tempo: 120 BPM
        let tempo = 500000; // microseconds per beat (120 BPM)

        for (const track of tracks) {
            for (const event of track.events) {
                if (event.type === 'meta' && event.metaType === 0x51 && event.data.length >= 3) {
                    tempo = (event.data[0] << 16) | (event.data[1] << 8) | event.data[2];
                    break;
                }
            }
            if (tempo !== 500000) break;
        }

        return {
            microsecondsPerBeat: tempo,
            bpm: Math.round(60000000 / tempo)
        };
    }

    extractTimeSignature(tracks) {
        let timeSig = { numerator: 4, denominator: 4 };

        for (const track of tracks) {
            for (const event of track.events) {
                if (event.type === 'meta' && event.metaType === 0x58 && event.data.length >= 4) {
                    timeSig = {
                        numerator: event.data[0],
                        denominator: Math.pow(2, event.data[1]),
                        clocksPerBeat: event.data[2],
                        num32nds: event.data[3]
                    };
                    break;
                }
            }
            if (timeSig.numerator !== 4) break;
        }

        return timeSig;
    }

    // ---- Low-level readers ----

    readUint8() {
        const val = this.bytes[this.pos++];
        return val;
    }

    readUint16() {
        const val = (this.bytes[this.pos] << 8) | this.bytes[this.pos + 1];
        this.pos += 2;
        return val;
    }

    readUint32() {
        const val = (this.bytes[this.pos] << 24) | (this.bytes[this.pos + 1] << 16) |
                    (this.bytes[this.pos + 2] << 8) | this.bytes[this.pos + 3];
        this.pos += 4;
        return val;
    }

    readVarLen() {
        let value = 0;
        let byte;
        do {
            byte = this.readUint8();
            value = (value << 7) | (byte & 0x7F);
        } while (byte & 0x80);
        return value;
    }

    readString(length) {
        let str = '';
        for (let i = 0; i < length; i++) {
            str += String.fromCharCode(this.bytes[this.pos++]);
        }
        return str;
    }

    readBytes(length) {
        const data = [];
        for (let i = 0; i < length; i++) {
            data.push(this.readUint8());
        }
        return data;
    }
}
