// Shared test helpers — note conversion functions
// Mirrors src/js/midi-parser.js NOTE_NAMES, noteNumberToName, noteNameToNumber

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

function noteNumberToName(noteNumber) {
  const octave = Math.floor(noteNumber / 12) - 1;
  const name = NOTE_NAMES[noteNumber % 12];
  return name + octave;
}

function noteNameToNumber(name) {
  const match = name.match(/^([A-G]#?)(-?\d)$/);
  if (!match) return null;
  const [, note, octave] = match;
  const noteIndex = NOTE_NAMES.indexOf(note);
  if (noteIndex === -1) return null;
  return (parseInt(octave) + 1) * 12 + noteIndex;
}

module.exports = { noteNumberToName, noteNameToNumber, NOTE_NAMES };
