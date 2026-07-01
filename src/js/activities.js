// Activity Engine - Generates learning activities from parsed songs
// Activities: Note Recognition, Rhythm Practice, Sight Reading, Play Along

class ActivityEngine {
    static generateActivities(song) {
        const notes = song.notes;
        if (notes.length === 0) return [];

        const activities = [];

        // Always include Note Recognition
        activities.push(this.createNoteRecognition(song));

        // Include Rhythm Practice if there's rhythmic variety
        if (new Set(notes.map(n => n.duration)).size > 1) {
            activities.push(this.createRhythmPractice(song));
        }

        // Include Sight Reading
        activities.push(this.createSightReading(song));

        // Include Play Along
        activities.push(this.createPlayAlong(song));

        return activities;
    }

    static createNoteRecognition(song) {
        const notes = song.notes;
        const uniqueNotes = [...new Set(notes.map(n => n.note))];
        const steps = uniqueNotes.map(note => ({
            targetNote: note,
            targetName: noteNumberToName(note)
        }));

        return {
            id: 'note-recognition',
            name: 'Note Recognition',
            icon: '🎯',
            description: 'Learn to identify each note in the song',
            steps,
            totalSteps: steps.length
        };
    }

    static createRhythmPractice(song) {
        const notes = song.notes;
        const rhythmSteps = [];
        let i = 0;
        while (i < notes.length) {
            const groupSize = Math.min(4, notes.length - i);
            rhythmSteps.push({
                notes: notes.slice(i, i + groupSize).map(n => ({
                    note: n.note,
                    duration: n.duration,
                    name: noteNumberToName(n.note)
                }))
            });
            i += groupSize;
        }

        return {
            id: 'rhythm-practice',
            name: 'Rhythm Practice',
            icon: '🥁',
            description: 'Tap along with the rhythm of the song',
            steps: rhythmSteps,
            totalSteps: rhythmSteps.length
        };
    }

    static createSightReading(song) {
        const notes = song.notes;
        const uniqueNotes = [...new Set(notes.map(n => n.note))];
        const noteNames = NOTE_NAMES;

        // Generate multiple-choice questions
        const steps = uniqueNotes.map(note => {
            const correct = noteNumberToName(note);
            const wrongAnswers = [];
            while (wrongAnswers.length < 3) {
                const randomNote = noteNames[Math.floor(Math.random() * 12)];
                const octave = Math.floor(note / 12) - 1 + Math.floor(Math.random() * 3) - 1;
                const wrong = randomNote + octave;
                if (wrong !== correct && !wrongAnswers.includes(wrong)) {
                    wrongAnswers.push(wrong);
                }
            }
            const options = [...wrongAnswers, correct].sort(() => Math.random() - 0.5);

            return {
                targetNote: note,
                targetName: correct,
                options
            };
        });

        return {
            id: 'sight-reading',
            name: 'Sight Reading',
            icon: '👀',
            description: 'Read and identify notes at a glance',
            steps,
            totalSteps: steps.length
        };
    }

    static createPlayAlong(song) {
        const notes = song.notes;

        return {
            id: 'play-along',
            name: 'Play Along',
            icon: '🎹',
            description: 'Play the song note by note',
            steps: notes.map(n => ({
                targetNote: n.note,
                targetName: noteNumberToName(n.note),
                duration: n.duration
            })),
            totalSteps: notes.length
        };
    }
}
