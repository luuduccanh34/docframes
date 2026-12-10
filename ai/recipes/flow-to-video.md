# Recipe: turn an existing flow into a video, GIF or still

```text
Use Docframes (run `pnpm docframes guide` in the site: it prints the guide folder. Read AGENTS.md there first). Work in the site folder.
Flow: <flow-id>. Output: <mp4 | gif | webm | png of step n>, locale <vi|en>, theme <light|dark>,
format <landscape|portrait>.

0. Videos are optional. If `@docframes/video` is not in the site's package.json, tell me: it uses Remotion
   (free for individuals and companies of up to 3 people). Install it only after my OK, as in docs page visuals/video.
1. Run `pnpm docframes validate src/visuals`. Do not write a video script or a Remotion component:
   the video is generated from the flow.
2. Check every step first: `pnpm docframes still <flow-id> --step <n> --out <temp dir>` and look at the PNGs.
   Text runs off the frame → shorten the step's body. Step too fast or slow → set `seconds` on it.
3. `pnpm docframes render <flow-id> --type <type> [--captions]`. Files land in out/video (git-ignored).
4. To show it in a page instead: <FlowVideo id="<flow-id>" /> in the MDX. Not next to a
   StepPlayer of the same flow.
```
