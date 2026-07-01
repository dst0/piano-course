// Sample Song Data with embedded minimal MIDI (base64-encoded)
// In production, these would be real MIDI files from /midi/ directory

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

function noteNumberToName(noteNumber) {
    const octave = Math.floor(noteNumber / 12) - 1;
    return NOTE_NAMES[noteNumber % 12] + octave;
}

// Build minimal MIDI from note sequences for demo purposes
function buildMinimalMidi(notes, tempoBpm = 120, timeDivision = 480) {
    // This generates a minimal valid MIDI file from an array of { note, startTime, duration, velocity }
    const events = [];

    // Add tempo event
    const tempoMicro = Math.round(60000000 / tempoBpm);
    const tempoBytes = [
        (tempoMicro >> 16) & 0xFF,
        (tempoMicro >> 8) & 0xFF,
        tempoMicro & 0xFF
    ];

    for (const n of notes) {
        events.push({
            delta: n.startTime,
            type: 'noteOn',
            channel: 0,
            note: n.note,
            velocity: n.velocity || 80
        });
        events.push({
            delta: n.startTime + n.duration,
            type: 'noteOff',
            channel: 0,
            note: n.note,
            velocity: 0
        });
    }

    // Sort by delta time
    events.sort((a, b) => a.delta - b.delta);

    // Build the binary MIDI file
    const chunks = [];

    // Write variable-length integer
    function writeVarLen(value) {
        const bytes = [];
        let v = value;
        bytes.push(v & 0x7F);
        while (v > 0x7F) {
            v >>= 7;
            bytes.unshift((v & 0x7F) | 0x80);
        }
        return bytes;
    }

    // Build track data
    let trackData = [];

    // Tempo meta event at delta 0
    trackData.push(...writeVarLen(0));
    trackData.push(0xFF, 0x51, 0x03, ...tempoBytes);

    // Time signature 4/4
    trackData.push(...writeVarLen(0));
    trackData.push(0xFF, 0x58, 0x04, 0x04, 0x02, 0x50, 0x08);

    for (const event of events) {
        trackData.push(...writeVarLen(event.delta));
        if (event.type === 'noteOn') {
            trackData.push(0x90, event.note, event.velocity);
        } else {
            trackData.push(0x80, event.note, 0);
        }
    }

    // Track end
    trackData.push(...writeVarLen(0));
    trackData.push(0xFF, 0x2F, 0x00);

    const trackChunk = new Uint8Array(8 + trackData.length);
    const view = new DataView(trackChunk.buffer);
    // "MTrk"
    trackChunk[0] = 0x4D; trackChunk[1] = 0x54; trackChunk[2] = 0x72; trackChunk[3] = 0x6B;
    view.setUint32(4, trackData.length);
    trackChunk.set(new Uint8Array(trackData), 8);

    // Header chunk
    const headerChunk = new Uint8Array(14);
    const headerView = new DataView(headerChunk.buffer);
    headerChunk[0] = 0x4D; headerChunk[1] = 0x54; headerChunk[2] = 0x68; headerChunk[3] = 0x64; // "MThd"
    headerView.setUint32(4, 6); // length
    headerView.setUint16(8, 1); // format 1
    headerView.setUint16(10, 1); // 1 track
    headerView.setUint16(12, timeDivision); // ticks per beat

    // Combine
    const midiData = new Uint8Array(headerChunk.length + trackChunk.length);
    midiData.set(headerChunk, 0);
    midiData.set(trackChunk, headerChunk.length);

    return midiData;
}

function midiToBase64(midiData) {
    let binary = '';
    for (let i = 0; i < midiData.length; i++) {
        binary += String.fromCharCode(midiData[i]);
    }
    return btoa(binary);
}

// Define sample songs with note data
const SONG_DEFS = [
    {
        id: 'twinkle',
        name: 'Twinkle Twinkle Little Star',
        icon: '⭐',
        description: 'A classic nursery rhyme',
        tempo: 90,
        notes: [
            { note: 60, startTime: 0, duration: 480, velocity: 80 },   // C4
            { note: 60, startTime: 480, duration: 480, velocity: 80 },  // C4
            { note: 67, startTime: 960, duration: 480, velocity: 80 },  // G4
            { note: 67, startTime: 1440, duration: 480, velocity: 80 }, // G4
            { note: 69, startTime: 1920, duration: 480, velocity: 80 }, // A4
            { note: 69, startTime: 2400, duration: 480, velocity: 80 }, // A4
            { note: 67, startTime: 2880, duration: 960, velocity: 80 }, // G4
            { note: 65, startTime: 3840, duration: 480, velocity: 80 }, // F4
            { note: 65, startTime: 4320, duration: 480, velocity: 80 }, // F4
            { note: 64, startTime: 4800, duration: 480, velocity: 80 }, // E4
            { note: 64, startTime: 5280, duration: 480, velocity: 80 }, // E4
            { note: 62, startTime: 5760, duration: 480, velocity: 80 }, // D4
            { note: 62, startTime: 6240, duration: 480, velocity: 80 }, // D4
            { note: 60, startTime: 6720, duration: 960, velocity: 80 }, // C4
        ]
    },
    {
        id: 'mary',
        name: 'Mary Had a Little Lamb',
        icon: '🐑',
        description: 'A gentle, simple melody',
        tempo: 100,
        notes: [
            { note: 64, startTime: 0, duration: 480, velocity: 80 },   // E4
            { note: 62, startTime: 480, duration: 480, velocity: 80 },  // D4
            { note: 60, startTime: 960, duration: 480, velocity: 80 },  // C4
            { note: 62, startTime: 1440, duration: 480, velocity: 80 }, // D4
            { note: 64, startTime: 1920, duration: 480, velocity: 80 }, // E4
            { note: 64, startTime: 2400, duration: 480, velocity: 80 }, // E4
            { note: 64, startTime: 2880, duration: 480, velocity: 80 }, // E4
            { note: 62, startTime: 3360, duration: 480, velocity: 80 }, // D4
            { note: 62, startTime: 3840, duration: 480, velocity: 80 }, // D4
            { note: 62, startTime: 4320, duration: 480, velocity: 80 }, // D4
            { note: 62, startTime: 4800, duration: 480, velocity: 80 }, // D4
            { note: 64, startTime: 5280, duration: 480, velocity: 80 }, // E4
            { note: 64, startTime: 5760, duration: 480, velocity: 80 }, // E4
            { note: 62, startTime: 6240, duration: 240, velocity: 80 }, // D4
            { note: 60, startTime: 6480, duration: 240, velocity: 80 }, // C4
            { note: 62, startTime: 6720, duration: 480, velocity: 80 }, // D4
            { note: 62, startTime: 7200, duration: 960, velocity: 80 }, // D4
        ]
    },
    {
        id: 'o-dear',
        name: 'Oh! Susanna',
        icon: '🎶',
        description: 'A cheerful folk song',
        tempo: 110,
        notes: [
            { note: 67, startTime: 0, duration: 480, velocity: 80 },   // G4
            { note: 69, startTime: 480, duration: 480, velocity: 80 },  // A4
            { note: 72, startTime: 960, duration: 480, velocity: 80 },  // C5
            { note: 67, startTime: 1440, duration: 960, velocity: 80 }, // G4
            { note: 69, startTime: 2400, duration: 240, velocity: 80 }, // A4
            { note: 67, startTime: 2640, duration: 480, velocity: 80 }, // G4
            { note: 64, startTime: 3120, duration: 480, velocity: 80 }, // E4
            { note: 62, startTime: 3600, duration: 480, velocity: 80 }, // D4
            { note: 60, startTime: 4080, duration: 480, velocity: 80 }, // C4
            { note: 62, startTime: 4560, duration: 960, velocity: 80 }, // D4
            { note: 64, startTime: 5520, duration: 240, velocity: 80 }, // E4
            { note: 67, startTime: 5760, duration: 480, velocity: 80 }, // G4
            { note: 69, startTime: 6240, duration: 960, velocity: 80 }, // A4
            { note: 67, startTime: 7200, duration: 240, velocity: 80 }, // G4
            { note: 65, startTime: 7440, duration: 480, velocity: 80 }, // F4
            { note: 64, startTime: 7920, duration: 480, velocity: 80 }, // E4
            { note: 62, startTime: 8400, duration: 960, velocity: 80 }, // D4
        ]
    },
    {
        id: 'hot-cross',
        name: 'Hot Cross Buns',
        icon: '🍞',
        description: 'Three notes, lots of fun!',
        tempo: 100,
        notes: [
            { note: 60, startTime: 0, duration: 480, velocity: 80 },   // C4
            { note: 60, startTime: 480, duration: 480, velocity: 80 },  // C4
            { note: 60, startTime: 960, duration: 480, velocity: 80 },  // C4
            { note: 62, startTime: 1440, duration: 480, velocity: 80 }, // D4
            { note: 62, startTime: 1920, duration: 480, velocity: 80 }, // D4
            { note: 62, startTime: 2400, duration: 480, velocity: 80 }, // D4
            { note: 64, startTime: 2880, duration: 480, velocity: 80 }, // E4
            { note: 64, startTime: 3360, duration: 480, velocity: 80 }, // E4
            { note: 64, startTime: 3840, duration: 480, velocity: 80 }, // E4
            { note: 64, startTime: 4320, duration: 480, velocity: 80 }, // E4
            { note: 62, startTime: 4800, duration: 480, velocity: 80 }, // D4
            { note: 62, startTime: 5280, duration: 480, velocity: 80 }, // D4
            { note: 60, startTime: 5760, duration: 480, velocity: 80 }, // C4
            { note: 60, startTime: 6240, duration: 480, velocity: 80 }, // C4
            { note: 60, startTime: 6720, duration: 480, velocity: 80 }, // C4
            { note: 62, startTime: 7200, duration: 480, velocity: 80 }, // D4
            { note: 62, startTime: 7680, duration: 480, velocity: 80 }, // D4
            { note: 64, startTime: 8160, duration: 480, velocity: 80 }, // E4
            { note: 64, startTime: 8640, duration: 960, velocity: 80 }, // E4
        ]
    },
    {
        id: 'jingle',
        name: 'Jingle Bells',
        icon: '🔔',
        description: 'A festive holiday classic',
        tempo: 130,
        notes: [
            { note: 65, startTime: 0, duration: 240, velocity: 80 },   // F4
            { note: 65, startTime: 240, duration: 240, velocity: 80 },  // F4
            { note: 65, startTime: 480, duration: 480, velocity: 80 },  // F4
            { note: 65, startTime: 960, duration: 240, velocity: 80 },  // F4
            { note: 65, startTime: 1200, duration: 240, velocity: 80 }, // F4
            { note: 65, startTime: 1440, duration: 480, velocity: 80 }, // F4
            { note: 65, startTime: 1920, duration: 240, velocity: 80 }, // F4
            { note: 67, startTime: 2160, duration: 240, velocity: 80 }, // G4
            { note: 64, startTime: 2400, duration: 480, velocity: 80 }, // E4
            { note: 62, startTime: 2880, duration: 240, velocity: 80 }, // D4
            { note: 60, startTime: 3120, duration: 480, velocity: 80 }, // C4
            { note: 67, startTime: 3840, duration: 240, velocity: 80 }, // G4
            { note: 67, startTime: 4080, duration: 240, velocity: 80 }, // G4
            { note: 67, startTime: 4320, duration: 480, velocity: 80 }, // G4
            { note: 67, startTime: 4800, duration: 240, velocity: 80 }, // G4
            { note: 69, startTime: 5040, duration: 240, velocity: 80 }, // A4
            { note: 67, startTime: 5280, duration: 240, velocity: 80 }, // G4
            { note: 65, startTime: 5520, duration: 240, velocity: 80 }, // F4
            { note: 64, startTime: 5760, duration: 240, velocity: 80 }, // E4
            { note: 65, startTime: 6000, duration: 480, velocity: 80 }, // F4
            { note: 62, startTime: 6720, duration: 240, velocity: 80 }, // D4
            { note: 62, startTime: 6960, duration: 240, velocity: 80 }, // D4
            { note: 62, startTime: 7200, duration: 480, velocity: 80 }, // D4
            { note: 64, startTime: 7680, duration: 240, velocity: 80 }, // E4
            { note: 67, startTime: 7920, duration: 240, velocity: 80 }, // G4
            { note: 69, startTime: 8160, duration: 480, velocity: 80 }, // A4
            { note: 71, startTime: 8640, duration: 240, velocity: 80 }, // B4
            { note: 69, startTime: 8880, duration: 480, velocity: 80 }, // A4
            { note: 67, startTime: 9360, duration: 240, velocity: 80 }, // G4
            { note: 65, startTime: 9600, duration: 240, velocity: 80 }, // F4
            { note: 64, startTime: 9840, duration: 480, velocity: 80 }, // E4
            { note: 65, startTime: 10320, duration: 960, velocity: 80 }, // F4
        ]
    },
    {
        id: 'ode-to-joy',
        name: 'Ode to Joy',
        icon: '🎵',
        description: "Beethoven's joyful melody",
        tempo: 110,
        notes: [
            { note: 64, startTime: 0, duration: 480, velocity: 80 },   // E4
            { note: 64, startTime: 480, duration: 480, velocity: 80 },  // E4
            { note: 65, startTime: 960, duration: 480, velocity: 80 },  // F4
            { note: 67, startTime: 1440, duration: 480, velocity: 80 }, // G4
            { note: 67, startTime: 1920, duration: 480, velocity: 80 }, // G4
            { note: 65, startTime: 2400, duration: 480, velocity: 80 }, // F4
            { note: 64, startTime: 2880, duration: 480, velocity: 80 }, // E4
            { note: 62, startTime: 3360, duration: 480, velocity: 80 }, // D4
            { note: 60, startTime: 3840, duration: 480, velocity: 80 }, // C4
            { note: 60, startTime: 4320, duration: 480, velocity: 80 }, // C4
            { note: 62, startTime: 4800, duration: 480, velocity: 80 }, // D4
            { note: 64, startTime: 5280, duration: 960, velocity: 80 }, // E4
            { note: 64, startTime: 6240, duration: 240, velocity: 80 }, // E4
            { note: 62, startTime: 6480, duration: 960, velocity: 80 }, // D4
            { note: 62, startTime: 7440, duration: 480, velocity: 80 }, // D4
            { note: 64, startTime: 7920, duration: 480, velocity: 80 }, // E4
            { note: 67, startTime: 8400, duration: 480, velocity: 80 }, // G4
            { note: 67, startTime: 8880, duration: 480, velocity: 80 }, // G4
            { note: 65, startTime: 9360, duration: 480, velocity: 80 }, // F4
            { note: 64, startTime: 9840, duration: 480, velocity: 80 }, // E4
            { note: 62, startTime: 10320, duration: 480, velocity: 80 }, // D4
            { note: 60, startTime: 10800, duration: 480, velocity: 80 }, // C4
            { note: 60, startTime: 11280, duration: 480, velocity: 80 }, // C4
            { note: 62, startTime: 11760, duration: 480, velocity: 80 }, // D4
            { note: 64, startTime: 12240, duration: 960, velocity: 80 }, // E4
            { note: 62, startTime: 13200, duration: 240, velocity: 80 }, // D4
            { note: 62, startTime: 13440, duration: 960, velocity: 80 }, // D4
            { note: 60, startTime: 14400, duration: 480, velocity: 80 }, // C4
            { note: 60, startTime: 14880, duration: 480, velocity: 80 }, // C4
            { note: 62, startTime: 15360, duration: 480, velocity: 80 }, // D4
            { note: 64, startTime: 15840, duration: 480, velocity: 80 }, // E4
            { note: 64, startTime: 16320, duration: 480, velocity: 80 }, // E4
            { note: 64, startTime: 16800, duration: 480, velocity: 80 }, // E4
            { note: 62, startTime: 17280, duration: 240, velocity: 80 }, // D4
            { note: 62, startTime: 17520, duration: 240, velocity: 80 }, // D4
            { note: 64, startTime: 17760, duration: 480, velocity: 80 }, // E4
            { note: 62, startTime: 18240, duration: 480, velocity: 80 }, // D4
            { note: 60, startTime: 18720, duration: 960, velocity: 80 }, // C4
        ]
    },
];

// Generate MIDI data and build song objects
function buildSongs() {
    const songs = SONG_DEFS.map(def => {
        const midiData = buildMinimalMidi(def.notes, def.tempo);
        return {
            id: def.id,
            name: def.name,
            icon: def.icon,
            description: def.description,
            midiData: midiToBase64(midiData),
            notes: def.notes,
            tempo: def.tempo
        };
    });

    // Score and sort by difficulty
    const scoredSongs = songs.map(song => {
        const pseudoSong = {
            header: { timeDivision: 480 },
            tempo: { bpm: song.tempo },
            notes: song.notes
        };
        const difficulty = DifficultyEngine.score(pseudoSong);
        return { ...song, difficulty };
    });

    scoredSongs.sort((a, b) => a.difficulty.total - b.difficulty.total);

    return scoredSongs;
}
