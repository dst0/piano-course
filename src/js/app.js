// Piano Learning Adventure - Main Application
// Ties together MIDI parsing, difficulty scoring, synth, and activities

class PianoApp {
    constructor() {
        this.songs = [];
        this.currentSong = null;
        this.currentActivity = null;
        this.currentStep = 0;
        this.synth = new PianoSynth();
        this.progress = this.loadProgress();
        this.pianoKeyMin = 48; // C3
        this.pianoKeyMax = 84; // C6
    }

    async init() {
        this.songs = buildSongs();
        this.renderHome();
        this.hideLoading();
    }

    // ---- Progress Management ----

    loadProgress() {
        try {
            const saved = localStorage.getItem('piano-progress');
            return saved ? JSON.parse(saved) : { completedSongs: [], stars: 0, activityStars: {} };
        } catch { return { completedSongs: [], stars: 0, activityStars: {} }; }
    }

    saveProgress() {
        localStorage.setItem('piano-progress', JSON.stringify(this.progress));
    }

    // ---- Screen Navigation ----

    showScreen(id) {
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        document.getElementById(id).classList.add('active');
    }

    hideLoading() {
        setTimeout(() => this.showScreen('home-screen'), 2200);
    }

    goHome() {
        this.showScreen('home-screen');
        this.renderHome();
    }

    goToSong() {
        this.showScreen('song-screen');
        this.renderSong();
    }

    // ---- Home Screen ----

    renderHome() {
        // Update stats
        document.getElementById('total-stars').textContent = this.progress.stars;
        document.getElementById('songs-complete').textContent = this.progress.completedSongs.length;

        const level = Math.min(5, Math.max(1, Math.floor(this.progress.stars / 5) + 1));
        document.getElementById('current-level').textContent = 'Level ' + level;

        const pct = this.songs.length > 0
            ? Math.round((this.progress.completedSongs.length / this.songs.length) * 100)
            : 0;
        document.getElementById('overall-progress').style.width = pct + '%';

        // Songs grid
        const list = document.getElementById('songs-list');
        list.innerHTML = '';

        this.songs.forEach((song, i) => {
            const completed = this.progress.completedSongs.includes(song.id);
            const unlocked = i === 0 || this.progress.completedSongs.includes(this.songs[i - 1].id);
            const card = document.createElement('div');
            card.className = 'song-card' + (completed ? ' completed' : '') + (!unlocked ? ' locked' : '');
            card.innerHTML = `
                <div class="song-card-header">
                    <span class="song-icon">${song.icon}</span>
                    <div>
                        <div class="song-card-title">${song.name}</div>
                        <div class="song-card-level">Level ${song.difficulty.level} · ${song.difficulty.total} pts</div>
                    </div>
                </div>
                <div class="song-card-concepts">
                    ${song.difficulty.concepts.slice(0, 3).map(c =>
                        `<span class="concept-tag">${DifficultyEngine.conceptInfo[c]?.icon || ''} ${DifficultyEngine.conceptInfo[c]?.name || c}</span>`
                    ).join('')}
                </div>
            `;
            if (unlocked) {
                card.onclick = () => this.openSong(song);
            }
            list.appendChild(card);
        });

        // Concepts grid
        this.renderConcepts();
    }

    renderConcepts() {
        const list = document.getElementById('concepts-list');
        list.innerHTML = '';
        const allConcepts = new Set();
        this.songs.forEach(s => s.difficulty.concepts.forEach(c => allConcepts.add(c)));

        allConcepts.forEach(key => {
            const info = DifficultyEngine.conceptInfo[key];
            if (!info) return;
            const mastered = this.songs.some(s =>
                s.difficulty.concepts.includes(key) && this.progress.completedSongs.includes(s.id)
            );
            const card = document.createElement('div');
            card.className = 'concept-card' + (mastered ? ' mastered' : '');
            card.innerHTML = `
                <div class="concept-icon">${info.icon}</div>
                <div class="concept-name">${info.name}</div>
                <div class="concept-status">${mastered ? '✓ Mastered' : 'Learning'}</div>
            `;
            list.appendChild(card);
        });
    }

    // ---- Song Screen ----

    openSong(song) {
        this.currentSong = song;
        this.showScreen('song-screen');
        this.renderSong();
    }

    renderSong() {
        if (!this.currentSong) return;
        const song = this.currentSong;

        document.getElementById('song-title').textContent = song.name;
        document.getElementById('song-level').textContent = 'Level ' + song.difficulty.level;

        // Build piano display
        this.buildPianoDisplay('piano-display', song);

        // Build activities
        const activities = ActivityEngine.generateActivities(song);
        const list = document.getElementById('activities-list');
        list.innerHTML = '';

        activities.forEach(activity => {
            const key = song.id + '-' + activity.id;
            const stars = this.progress.activityStars[key] || 0;
            const completed = stars > 0;
            const card = document.createElement('div');
            card.className = 'activity-card' + (completed ? ' completed' : '');
            card.innerHTML = `
                <div class="activity-icon">${activity.icon}</div>
                <div class="activity-info">
                    <div class="activity-name">${activity.name}</div>
                    <div class="activity-desc">${activity.description}</div>
                    <div class="activity-stars">
                        ${[1, 2, 3].map(s => `<span class="activity-star ${s <= stars ? 'earned' : 'empty'}">⭐</span>`).join('')}
                    </div>
                </div>
            `;
            card.onclick = () => this.startActivity(activity);
            list.appendChild(card);
        });
    }

    async playSong() {
        if (!this.currentSong) return;
        await this.synth.init();
        const songData = {
            header: { timeDivision: 480 },
            tempo: { bpm: this.currentSong.tempo || 120 },
            notes: this.currentSong.notes
        };
        this.synth.playSong(songData);
    }

    // ---- Piano Keyboard ----

    buildPianoDisplay(containerId, song) {
        const container = document.getElementById(containerId);
        container.innerHTML = '';
        container.className = 'piano-keyboard';

        const minNote = Math.max(this.pianoKeyMin, Math.min(...song.notes.map(n => n.note)) - 2);
        const maxNote = Math.min(this.pianoKeyMax, Math.max(...song.notes.map(n => n.note)) + 2);

        const whiteNotes = [0, 2, 4, 5, 7, 9, 11]; // C, D, E, F, G, A, B
        const blackNotes = [1, 3, 6, 8, 10]; // C#, D#, F#, G#, A#

        let whiteIndex = 0;
        for (let note = minNote; note <= maxNote; note++) {
            const noteInOctave = note % 12;
            const isBlack = blackNotes.includes(noteInOctave);

            if (!isBlack) {
                const key = document.createElement('div');
                key.className = 'piano-key-white';
                key.dataset.note = note;

                const label = document.createElement('span');
                label.className = 'note-label';
                label.textContent = noteNumberToName(note);
                key.appendChild(label);

                key.onclick = () => this.onPianoKeyClick(note, key);
                container.appendChild(key);
                whiteIndex++;
            }
        }

        // Add black keys
        whiteIndex = 0;
        for (let note = minNote; note <= maxNote; note++) {
            const noteInOctave = note % 12;
            if (blackNotes.includes(noteInOctave)) {
                const key = document.createElement('div');
                key.className = 'piano-key-black';
                key.dataset.note = note;
                key.style.left = (whiteIndex * 50 - 16) + 'px';
                key.onclick = () => this.onPianoKeyClick(note, key);
                container.appendChild(key);
            } else {
                whiteIndex++;
            }
        }
    }

    async onPianoKeyClick(note, element) {
        if (!this.synth.initialized) await this.synth.init();
        const synth = new Tone.Synth({ oscillator: { type: 'triangle' } }).toDestination();
        synth.triggerAttackRelease(noteNumberToName(note), '8n');

        element.classList.add('active');
        setTimeout(() => element.classList.remove('active'), 200);

        // Check if we're in an activity
        if (this.currentActivity && this.currentStep < this.currentActivity.steps.length) {
            const step = this.currentActivity.steps[this.currentStep];
            if (step.targetNote === note) {
                element.classList.add('correct');
                this.synth.playFeedback(true);
                this.advanceStep();
            } else {
                element.classList.add('wrong');
                this.synth.playFeedback(false);
            }
            setTimeout(() => {
                element.classList.remove('correct', 'wrong');
            }, 500);
        }
    }

    // ---- Activities ----

    startActivity(activity) {
        this.currentActivity = activity;
        this.currentStep = 0;
        this.showScreen('activity-screen');
        this.renderActivity();
    }

    renderActivity() {
        if (!this.currentActivity) return;
        const activity = this.currentActivity;
        const step = activity.steps[this.currentStep];

        document.getElementById('activity-title').textContent = activity.name;
        document.getElementById('current-step').textContent = this.currentStep + 1;
        document.getElementById('total-steps').textContent = activity.totalSteps;

        const content = document.getElementById('activity-content');
        content.innerHTML = '';

        switch (activity.id) {
            case 'note-recognition':
                this.renderNoteRecognition(content, step, activity);
                break;
            case 'rhythm-practice':
                this.renderRhythmPractice(content, step, activity);
                break;
            case 'sight-reading':
                this.renderSightReading(content, step, activity);
                break;
            case 'play-along':
                this.renderPlayAlong(content, step, activity);
                break;
        }
    }

    renderNoteRecognition(container, step, activity) {
        container.innerHTML = `
            <div class="note-recognition">
                <div class="activity-instructions">
                    <h3>Find the note ${step.targetName}</h3>
                    <p>Click the correct key on the piano below</p>
                </div>
                <div class="note-display">${step.targetName}</div>
                <div id="activity-piano" class="piano-keyboard"></div>
            </div>
        `;

        // Build a focused piano around the target note
        const pianoDiv = document.getElementById('activity-piano');
        const minNote = Math.max(this.pianoKeyMin, step.targetNote - 5);
        const maxNote = Math.min(this.pianoKeyMax, step.targetNote + 5);

        const whiteNotes = [0, 2, 4, 5, 7, 9, 11];
        const blackNotes = [1, 3, 6, 8, 10];
        let whiteIndex = 0;

        for (let note = minNote; note <= maxNote; note++) {
            const noteInOctave = note % 12;
            if (!blackNotes.includes(noteInOctave)) {
                const key = document.createElement('div');
                key.className = 'piano-key-white';
                key.style.width = '40px';
                key.style.height = '140px';

                const label = document.createElement('span');
                label.className = 'note-label';
                label.textContent = noteNumberToName(note);
                key.appendChild(label);

                key.onclick = () => this.onActivityKeyClick(note, step, key);
                pianoDiv.appendChild(key);
                whiteIndex++;
            }
        }
    }

    renderRhythmPractice(container, step, activity) {
        container.innerHTML = `
            <div class="activity-instructions">
                <h3>Rhythm Group ${this.currentStep + 1}</h3>
                <p>Listen and tap along with the rhythm</p>
            </div>
            <div class="rhythm-display">
                ${step.notes.map((n, i) => `
                    <div class="rhythm-beat ${n.duration >= 960 ? 'whole' : n.duration >= 480 ? 'half' : 'quarter'}"
                         data-index="${i}" data-note="${n.note}">
                        ${n.name}
                    </div>
                `).join('')}
            </div>
            <button class="play-btn" onclick="app.playRhythmGroup()">▶ Play Rhythm</button>
        `;

        // Add click handlers to rhythm beats
        container.querySelectorAll('.rhythm-beat').forEach((beat, i) => {
            beat.onclick = async () => {
                if (!this.synth.initialized) await this.synth.init();
                const note = parseInt(beat.dataset.note);
                const synth = new Tone.Synth({ oscillator: { type: 'triangle' } }).toDestination();
                synth.triggerAttackRelease(noteNumberToName(note), '8n');
                beat.classList.add('active');
                setTimeout(() => beat.classList.remove('active'), 300);
            };
        });
    }

    playRhythmGroup() {
        if (!this.currentActivity || !this.synth.initialized) return;
        const step = this.currentActivity.steps[this.currentStep];
        let time = 0;
        step.notes.forEach(n => {
            const dur = n.duration / 480; // normalize to beats
            this.synth.playNote(n.note, dur >= 2 ? '2n' : dur >= 1 ? '4n' : '8n', time);
            time += dur;
        });
    }

    renderSightReading(container, step, activity) {
        container.innerHTML = `
            <div class="sight-reading">
                <div class="activity-instructions">
                    <h3>What note is this?</h3>
                    <p>Listen and select the correct answer</p>
                </div>
                <div class="staff-display">
                    <div class="note-on-staff">♪</div>
                    <button class="play-btn" onclick="app.playSightNote(${step.targetNote})">▶ Play Note</button>
                </div>
                <div class="note-options">
                    ${step.options.map(opt => `
                        <button class="note-option" data-note="${opt}">${opt}</button>
                    `).join('')}
                </div>
            </div>
        `;

        container.querySelectorAll('.note-option').forEach(btn => {
            btn.onclick = () => {
                if (btn.dataset.note === step.targetName) {
                    btn.classList.add('correct');
                    this.synth.playFeedback(true);
                    setTimeout(() => this.advanceStep(), 600);
                } else {
                    btn.classList.add('wrong');
                    this.synth.playFeedback(false);
                }
            };
        });
    }

    async playSightNote(note) {
        if (!this.synth.initialized) await this.synth.init();
        const synth = new Tone.Synth({ oscillator: { type: 'triangle' } }).toDestination();
        synth.triggerAttackRelease(noteNumberToName(note), '2n');
    }

    renderPlayAlong(container, step, activity) {
        container.innerHTML = `
            <div class="play-along">
                <div class="activity-instructions">
                    <h3>Play the Song</h3>
                    <p>Play each note as it appears. Target: <strong>${step.targetName}</strong></p>
                </div>
                <div class="note-display">${step.targetName}</div>
                <div id="activity-piano" class="piano-keyboard"></div>
            </div>
        `;

        // Build piano (reuse logic)
        const pianoDiv = document.getElementById('activity-piano');
        const notes = this.currentSong.notes;
        const minNote = Math.max(this.pianoKeyMin, Math.min(...notes.map(n => n.note)) - 1);
        const maxNote = Math.min(this.pianoKeyMax, Math.max(...notes.map(n => n.note)) + 1);

        const whiteNotes = [0, 2, 4, 5, 7, 9, 11];
        const blackNotes = [1, 3, 6, 8, 10];
        let whiteIndex = 0;

        for (let note = minNote; note <= maxNote; note++) {
            const noteInOctave = note % 12;
            if (!blackNotes.includes(noteInOctave)) {
                const key = document.createElement('div');
                key.className = 'piano-key-white';
                key.style.width = '36px';

                const label = document.createElement('span');
                label.className = 'note-label';
                label.textContent = noteNumberToName(note);
                key.appendChild(label);

                key.onclick = () => this.onActivityKeyClick(note, step, key);
                pianoDiv.appendChild(key);
                whiteIndex++;
            }
        }
    }

    onActivityKeyClick(note, step, element) {
        async function play() {
            if (!app.synth.initialized) await app.synth.init();
            const synth = new Tone.Synth({ oscillator: { type: 'triangle' } }).toDestination();
            synth.triggerAttackRelease(noteNumberToName(note), '8n');
        }
        play();

        if (step.targetNote === note) {
            element.classList.add('correct');
            this.synth.playFeedback(true);
            setTimeout(() => {
                element.classList.remove('correct');
                this.advanceStep();
            }, 400);
        } else {
            element.classList.add('wrong');
            this.synth.playFeedback(false);
            setTimeout(() => element.classList.remove('wrong'), 300);
        }
    }

    advanceStep() {
        this.currentStep++;
        if (this.currentStep >= this.currentActivity.totalSteps) {
            this.completeActivity();
        } else {
            this.renderActivity();
        }
    }

    completeActivity() {
        const key = this.currentSong.id + '-' + this.currentActivity.id;
        const stars = Math.min(3, (this.progress.activityStars[key] || 0) + 1);
        this.progress.activityStars[key] = stars;
        this.progress.stars += stars;

        if (!this.progress.completedSongs.includes(this.currentSong.id)) {
            this.progress.completedSongs.push(this.currentSong.id);
        }

        this.saveProgress();

        // Show celebration
        const modal = document.getElementById('celebration-modal');
        document.getElementById('celebration-title').textContent =
            stars === 3 ? 'Perfect!' : stars === 2 ? 'Great Job!' : 'Well Done!';
        document.getElementById('celebration-message').textContent =
            `You completed ${this.currentActivity.name}!`;
        document.getElementById('stars-earned').innerHTML =
            Array(stars).fill('<span class="star">⭐</span>').join('');
        modal.classList.add('active');
    }

    closeCelebration() {
        document.getElementById('celebration-modal').classList.remove('active');
        this.goToSong();
    }
}

// Initialize the app
const app = new PianoApp();
window.app = app;

document.addEventListener('DOMContentLoaded', () => app.init());
