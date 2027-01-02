import type { GameManifest } from "@/lib/kit/manifest";

export const musicManifest: GameManifest = {
  id: "music",
  title: "Bop Box",
  status: "playable",
  route: "/music",
  kind: "Music studio",
  category: "music",
  players: "1",
  sessionMinutes: [3, 30],
  tagline: "Fifteen tunes, eleven of them from 1981. Fourteen ways to make them bop.",
  blurb: "A tiny jukebox from the first days of the PC, rebuilt with live sheet music, a glowing keyboard and a whole band behind every note.",
  inspiredBy: { originalTitle: "Music", file: "MUSIC.BAS", publisher: "IBM", year: 1981 },
  palette: ["#ff4f9a", "#6a48ff", "#13c2e3"],
  accent: "#ff4f9a",
  // Two beamed eighth notes.
  emblem:
    "M8 4.6 20 2.2v3.3L8 7.9zM8 6.5h1.9V17H8zM18.1 4.5H20V15h-1.9zM2.9 17.4a3.3 2.5-20 1 0 6.6 0 3.3 2.5-20 1 0-6.6 0zM13 15.4a3.3 2.5-20 1 0 6.6 0 3.3 2.5-20 1 0-6.6 0z",
  stats: [
    { value: "15", label: "tunes" },
    { value: "14", label: "styles" },
    { value: "1981", label: "first played" },
  ],
  modes: ["Orchestra", "Pop", "Jazz", "House", "Dangdut", "Koplo", "Reggae", "Keroncong", "Lo-fi", "Hip-hop", "Solo", "PC Speaker ’81", "AI Remix", "Original Score"],
  trivia: [
    "Its pitch math started from a rounded-off number, so the note A came out at 441 Hz instead of 440.",
    "To play silence, the program played a note at 32,767 Hz: far too high for anyone to hear.",
    "La Cucaracha means “the cockroach”, so the song menu filed it under BUG.",
    "The on-screen piano had only 26 keys. Some notes played right off the edge of it.",
    "Two of its BASIC programs credit Bach on the title screen. Neither piece they play is by him.",
  ],
  achievements: [
    { id: "first-note", title: "First Note", hint: "Press play on any tune", tier: "common" },
    { id: "beep-beep", title: "Beep Beep", hint: "Hear a tune the way the 1981 speaker played it", tier: "common" },
    { id: "band-leader", title: "Band Leader", hint: "Mute a player in the band, then bring them back", tier: "common" },
    { id: "take-it-home", title: "Take It Home", hint: "Download an arrangement as MIDI", tier: "common" },
    { id: "whole-jukebox", title: "Whole Jukebox", hint: "Play every one of the twelve tunes from A to L", tier: "rare" },
    { id: "style-hopper", title: "Style Hopper", hint: "Try every style at least once", tier: "rare" },
    { id: "long-version", title: "The Long Version", hint: "Hear a full-length piece to its last note", tier: "rare" },
    { id: "concert-hall", title: "Concert Hall", hint: "Hear every full-length piece to its last note", tier: "legendary" },
    { id: "not-actually-bach", title: "Not Actually Bach", hint: "Play William Tell, the Minuet in G and the Musette in D", tier: "common" },
  ],
};
