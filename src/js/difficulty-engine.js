// Difficulty Scoring Engine
// Analyzes MIDI songs and assigns difficulty scores for curriculum ordering

class DifficultyEngine {
    static score(song) {
        const notes = song.notes;
        if (notes.length === 0) return { total: 0, breakdown: {}, level: 1, concepts: [] };

        const range = this.calculateNoteRange(notes);
        const rhythm = this.calculateRhythmComplexity(notes);
        const coordination = this.calculateHandCoordination(notes);
        const tempo = this.calculateTempoDifficulty(song.tempo);
        const technique = this.calculateTechniqueDifficulty(notes);

        const total = Math.min(100,
            range.score * 0.25 +
            rhythm.score * 0.25 +
            coordination.score * 0.2 +
            tempo.score * 0.15 +
            technique.score * 0.15
        );

        return {
            total: Math.round(total),
            breakdown: {
                range: Math.round(range.score),
                rhythm: Math.round(rhythm.score),
                coordination: Math.round(coordination.score),
                tempo: Math.round(tempo.score),
                technique: Math.round(technique.score)
            },
            level: this.scoreToLevel(total),
            concepts: this.identifyConcepts(notes, song.tempo, range, rhythm, coordination)
        };
    }

    static calculateNoteRange(notes) {
        const noteNumbers = notes.map(n => n.note);
        const min = Math.min(...noteNumbers);
        const max = Math.max(...noteNumbers);
        const range = max - min;

        let score;
        if (range <= 7) score = 10;
        else if (range <= 12) score = 25;
        else if (range <= 19) score = 45;
        else if (range <= 27) score = 70;
        else score = 100;

        return { score, range, min, max };
    }

    static calculateRhythmComplexity(notes) {
        if (notes.length === 0) return { score: 0, details: {} };

        const durations = notes.map(n => n.duration);
        const uniqueDurations = new Set(durations);

        let syncopatedCount = 0;
        for (const note of notes) {
            const beat = note.startTime % 480;
            if (beat !== 0 && beat !== 240) syncopatedCount++;
        }
        const syncopationRatio = syncopatedCount / notes.length;

        let score = 20;
        score += uniqueDurations.size * 10;
        score += syncopationRatio * 40;
        score = Math.min(100, Math.max(0, score));

        return { score, details: { uniqueDurations: uniqueDurations.size, syncopationRatio: Math.round(syncopationRatio * 100) / 100 } };
    }

    static calculateHandCoordination(notes) {
        if (notes.length === 0) return { score: 0, details: {} };

        let maxSimultaneous = 1;
        for (let i = 0; i < notes.length; i++) {
            let simultaneous = 1;
            for (let j = i + 1; j < notes.length; j++) {
                if (notes[j].startTime <= notes[i].endTime && notes[j].endTime >= notes[i].startTime) {
                    simultaneous++;
                }
            }
            maxSimultaneous = Math.max(maxSimultaneous, simultaneous);
        }

        let handCrossing = 0;
        for (let i = 1; i < notes.length; i++) {
            if (Math.abs(notes[i].note - notes[i - 1].note) > 12) handCrossing++;
        }

        let score = 10 + (maxSimultaneous - 1) * 15 + handCrossing * 5;
        score = Math.min(100, Math.max(0, score));

        return { score, details: { maxSimultaneous: Math.min(maxSimultaneous, 10), handCrossing } };
    }

    static calculateTempoDifficulty(tempo) {
        const bpm = tempo.bpm;
        let score;
        if (bpm <= 60) score = 5;
        else if (bpm <= 80) score = 20;
        else if (bpm <= 100) score = 40;
        else if (bpm <= 120) score = 60;
        else if (bpm <= 140) score = 80;
        else score = 100;
        return { score, bpm };
    }

    static calculateTechniqueDifficulty(notes) {
        if (notes.length < 2) return { score: 0, details: {} };

        let maxConsecutive = 1, currentRun = 1;
        for (let i = 1; i < notes.length; i++) {
            if (Math.abs(notes[i].note - notes[i - 1].note) <= 2) {
                currentRun++;
                maxConsecutive = Math.max(maxConsecutive, currentRun);
            } else {
                currentRun = 1;
            }
        }

        return { score: Math.min(100, 10 + maxConsecutive * 3), details: { maxConsecutive } };
    }

    static scoreToLevel(score) {
        if (score <= 20) return 1;
        if (score <= 35) return 2;
        if (score <= 50) return 3;
        if (score <= 70) return 4;
        return 5;
    }

    static identifyConcepts(notes, tempo, range, rhythm, coordination) {
        const concepts = [];
        if (notes.length > 0) concepts.push('singleNotes');
        if (range.range > 7) concepts.push('wideRange');
        if (coordination.details.maxSimultaneous > 1) concepts.push('chords');
        if (coordination.details.handCrossing > 0) concepts.push('handCrossing');
        if (rhythm.details.syncopationRatio > 0.2) concepts.push('syncopation');
        if (tempo.bpm > 100) concepts.push('fastTempo');
        return [...new Set(concepts)];
    }

    static conceptInfo = {
        singleNotes: { name: 'Single Notes', icon: '🎵', description: 'Playing individual notes' },
        wideRange: { name: 'Wide Range', icon: '🎹', description: 'Notes across the keyboard' },
        chords: { name: 'Chords', icon: '🎶', description: 'Multiple notes together' },
        handCrossing: { name: 'Hand Crossing', icon: '🤝', description: 'Moving hands across keyboard' },
        syncopation: { name: 'Syncopation', icon: '🥁', description: 'Off-beat rhythms' },
        fastTempo: { name: 'Fast Tempo', icon: '⚡', description: 'Playing at faster speeds' }
    };
}
