# Piano Learning Course

A single-page piano learning application for children (ages 5-12) that uses MIDI-based songs ordered by difficulty to progressively teach piano playing through interactive activities.

## Architecture

### Core Components

1. **MIDI Parser & Difficulty Engine** - Parses MIDI files, extracts difficulty metrics
2. **Learning Engine** - Manages curriculum progression and concept unlocking
3. **Activity Engine** - Powers interactive learning activities
4. **Audio Engine** - Uses Tone.js for MIDI playback and piano synthesis
5. **Progress Tracker** - Persists learning progress via localStorage

### Tech Stack

- **Vanilla HTML/CSS/JS** - No framework overhead, compiles to single file
- **Tone.js** - Audio synthesis and MIDI playback via CDN
- **Custom MIDI Parser** - Lightweight parser for .mid files
- **Canvas API** - Piano keyboard visualization and activity rendering
- **localStorage** - Progress persistence (no server needed)

### Difficulty Scoring Metrics

- **Note Range** (0-25 points): Spread between lowest and highest notes
- **Rhythm Complexity** (0-25 points): Variety of note durations
- **Hand Coordination** (0-25 points): Simultaneous notes, crossing hands
- **Tempo** (0-25 points): Beats per minute of the piece
- **Total Score**: 0-100, determines curriculum level

### Curriculum Structure

- **Level 1 (0-20)**: Single notes, simple rhythms, 5-finger patterns
- **Level 2 (21-35)**: Intervals, basic chords, simple melodies
- **Level 3 (36-50)**: Two-hand coordination, more complex rhythms
- **Level 4 (51-70)**: Scales, arpeggios, dynamic playing
- **Level 5 (71-100)**: Advanced pieces, expression, technique

### Activity Types

1. **Note Recognition** - Tap the correct key when shown a note name
2. **Rhythm Tapping** - Tap along with the rhythm pattern
3. **Sight Reading** - Read simplified notation and play the notes
4. **Play Along** - Follow the falling notes visualization while playing
5. **Memory Challenge** - Listen and reproduce short phrases

### File Structure

```
piano-course/
├── src/
│   ├── index.html          # Main HTML template
│   ├── css/
│   │   └── main.css        # All styles
│   ├── js/
│   │   ├── app.js          # Main application
│   │   ├── midi-parser.js  # MIDI file parser
│   │   ├── difficulty.js   # Difficulty scoring engine
│   │   ├── audio.js        # Tone.js audio engine
│   │   ├── piano.js        # Piano keyboard visualization
│   │   ├── activities.js   # Activity definitions and logic
│   │   └── progress.js     # Progress tracking
│   └── midi/               # Sample MIDI files (base64 encoded)
├── build.js                # Build script to compile to single HTML
├── tests/
│   ├── midi-parser.test.js
│   ├── difficulty.test.js
│   └── activities.test.js
└── ARCHITECTURE.md
```

### Build Pipeline

1. Read all source files
2. Inline CSS into HTML `<style>` tags
3. Inline JS into HTML `<script>` tags
4. Base64-encode MIDI files into JS constants
5. Output single `piano.html` file
6. Deploy to S3 via destinationworks.com.au deploy.sh

## Design System

### Color Palette

- **Primary**: #6366F1 (Indigo) - Main brand color
- **Secondary**: #F59E0B (Amber) - Accent/highlights
- **Success**: #10B981 (Emerald) - Correct answers/progress
- **Error**: #EF4444 (Red) - Incorrect answers
- **Background**: #F8FAFC (Light gray)
- **Text**: #1E293B (Dark slate)

### Typography

- **Headings**: 'Nunito', sans-serif (friendly, rounded)
- **Body**: 'Nunito', sans-serif
- **Code/Notes**: 'Roboto Mono', monospace

### UI Principles

- Large touch targets (min 48px)
- Clear visual feedback for all interactions
- Progress indicators on all screens
- Child-friendly icons and animations
- Responsive down to 768px (tablet)
