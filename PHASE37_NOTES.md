# Phase 3.7 audio integration
- Original OGG/MP3 in assets/audio/ (22 names × 2 formats). MIDI editing originals remain in delivered ZIP. boss, boss_berserk, special are reserved for Phase 4, not fetched during Phase 3.7.
- AudioManager: Web Audio, OGG support detection with MP3 fallback, per-track decoded-buffer cache, sequential 140ms fade, explore position preserved, SE event throttling, user gesture unlock, visibility suspend, independent volume/mutes (35/55 defaults), global mute, localStorage nyan-dungeon-audio-v1. No Firebase changes.
- Hooked completed walk/turn, stairs, battle timeline, ambush, victory/defeat, chest rewards (not mimic), traps, correct/wrong puzzles, successful heal, menu/equip. Audio not a prerequisite for any gameplay.
- Assets must be uploaded as binary files separately if connector cannot transfer them. Real Safari/Chrome playback, actual audio gain, loop seam and frame interaction remain device QA.
