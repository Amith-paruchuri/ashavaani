# AshaVaani demo video

- `SCRIPT.md`: the voiceover script (12 lines, 2:00), what to record on Monday, what to animate.
- `comp.html`: the whole video as one web page. Every frame is a pure function of time.
- `AshaVaani_demo_draft.mp4`: the 1080p draft, silent, with the script burned in as captions.

## Preview

Open `comp.html?play` in Chrome to watch it live, or `comp.html?t=58` to freeze one moment. `comp.html?play&from=70` starts at 1:10.

## Swap in the real material

1. **Voiceover**: once the recorded lines arrive, set each line's start and end in the `VO` table near the top of the script in `comp.html` to match the audio, and shift the beats that follow by the same amount. The captions re-time themselves.
2. **B-roll 1 and 2**: replace the dark placeholder panel (`#panel`) with a `<video>` or with frames from the clip. The panel already morphs in and out at the right moments: 0:00 to 0:10 and 0:22 to 0:27.
3. **Animation**: replace the placeholder figures inside `#anim` (0:10 to 0:22) with the team's animation, exported as a transparent video or image sequence at 620 by 720.

## Render

```bash
python3 ~/.claude/skills/onetake/scripts/render.py comp.html --out AshaVaani_demo_draft.mp4            # 1080p30 draft
python3 ~/.claude/skills/onetake/scripts/render.py comp.html --out AshaVaani_demo.mp4 --final           # 4K60, after the cut is approved
```

Then lay the voiceover and a low royalty-free music bed under it in any editor (or ask Claude to mix it in).

The app screens are simplified on purpose: bigger type, fewer elements, the same flow as the real app.
