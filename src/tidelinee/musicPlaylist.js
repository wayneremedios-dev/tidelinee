// Tidelinee Ambient Music Playlist
// Default tracks use built-in Web Audio synthesis (zero external assets required).
// To add custom royalty-free MP3s, place them in public/audio/ and add entries like:
//   { title: 'Miramar Sunset', artist: 'Local MP3', src: '/audio/miramar-sunset.mp3' }

export const MUSIC_PLAYLIST = [
  {
    title: 'ambient',
    artist: 'leberch',
    src: '/audio/leberch-ambient.mp3',
  },
  {
    title: 'lofi',
    artist: 'velariomusic',
    src: '/audio/velariomusic-lofi.mp3',
  },
  {
    title: 'Arabian Sea Drift (Ambient)',
    artist: 'Tidelinee Synth',
    preset: 'drift',
    src: null,
  },
  {
    title: 'Susegad Dusk (Soft Chimes)',
    artist: 'Tidelinee Synth',
    preset: 'chimes',
    src: null,
  },
  // Example custom MP3 entry:
  // { title: 'Goan Evening Guitar', artist: 'Custom Audio', src: '/audio/goan-evening.mp3' },
];
