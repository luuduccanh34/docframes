# Recipe: a data flow as a 3D scroll journey (khung flow số 1)

The standard way to teach a **data flow** in this hub. One data file, no 3D code: the frame already knows the ten shapes, the twelve motions, the camera, the labels, the phone layout and the three chapters (problem → parts → flow).

Use it only when all three are true: there is one piece of data to follow, it has a start and an end, and it changes place or form on the way. Otherwise use a diagram or `StepPlayer`.

```text
Use Docframes (run `pnpm docframes guide` in the site: it prints the guide folder. Read AGENTS.md there first).
Topic: <technology>. Source: <docs file or lab>.

1. Read ai/frames/flow-1/SPEC.md sections 5-11. Answer the 20 questions of section 13 in
   notes/<topic>-journey.md of this repo (examples in ai/frames/flow-1: spark.md, kafka.md). No source for an answer? Ask me. Don't guess.
2. Show me the sheet. Wait for my OK.
3. pnpm docframes new journey <id> src/visuals/<topic>, then fill it from the sheet.
4. Register it in src/visuals/journeys.ts. Run pnpm docframes check --strict. Fix what the hints say (max two rounds).
5. Look at every station in the browser, at 1440px and 375px.
6. Embed it: <Journey id="<id>" /> on the data-flow page.
```

Complete examples: `apps/docs/src/visuals/spark/supermart.journey.ts` (batch, measured numbers) and `apps/docs/src/visuals/kafka/order-paid.journey.ts` (stream, a machine that dies). Schema: `ai/json-schema/journey.schema.json`.

## From the sheet to the file

| Sheet | File |
|---|---|
| 1-2 question, input, output | `title`, first and last station, `profile` |
| 3 the piece of data to follow | `hero.parcel` |
| 4 objects | `world.places`, `world.floors` |
| 5, 12 relations, logical and physical | `on: "<floor>"`, `belts` (same machine), `trucks` (between machines) |
| 6-7 actions | `acts` of each station |
| 8 stations | `stations` |
| 10 who coordinates, who keeps state | `tower`, `panel` |
| 11 failure | `fail`, `lamp`; the title starts with "Nếu" / "If" |
| 13 sources | `claim` and `sources` of each `more` and of `profile` |
| 14 sample rows | `parcels[].face` |
| 16 where the metaphor is wrong | fix the scene or say how it really works in `more`; `{ limit: "..." }` only for what cannot be fixed |
| 17-18 situation and guess | `brief`, `guess` |
| 19 parts | `tour` |
| 20 facts | `meter`, `profile` |

## The twelve motions

| Motion | Act |
|---|---|
| đi | `move` (belt, or a hop on the same machine), `ship` (truck) |
| rẽ nhánh | `move` with one destination per parcel: `to: { "row-1": "bin-0", "row-2": "bin-3" }` |
| nhân bản | `copy` (`via` a truck when it crosses machines; `lead` when the reader follows the copy) |
| loại bỏ | `drop`, or `pass` with `drop` and `out` at a gate |
| đổi mặt | `stamp`, `pass` with `stamp`, or `note` on a panel |
| nhập lại | `merge` |
| tách ra | `split` |
| xếp thứ tự | `sort` |
| cất/lấy | `move` into or out of a `shelf` or `tray`; a pale copy stays behind by itself |
| chờ | nothing to write: parcels that stop on a belt queue up |
| phát lệnh | `signal` |
| hỏng rồi làm lại | `fail` (a floor takes everything on it), then `lead`, `copy` or `move` |

## Laying out the world

- Metres on the ground: **+x runs to the lower right, −z to the upper right**. A flow reads best along +x, then −z.
- Place the machines first, then the stations. A machine keeps one floor for the whole story; leave 3-4 m between floors.
- Lanes of the same machine lie next to each other. Belts are 1.6 m wide, so keep lanes 4 m apart.
- A belt corner needs 2.6 m on each side. A truck's road sticks out 3.8 m past both ends.
- Keep the tower and the panels off the route of the data.

## Time and camera

- `t` counts story units from the start of the station. One unit is about an eighth of a screen of scrolling. A move of one parcel takes 5-8 units, a truck trip 10-14, words need at least 10 units on screen.
- `enter` is when the words appear. Let the main motion finish while they are visible.
- Start with `camera: { see: ["id", "id"] }`, then look. Too wide, or the words cover something? Give the exact shot: `{ at: [x, y, z], w: <metres across> }`.
- Words go on the side where the scene is empty (`side`). Alternate when you can.
- Label at most 5-6 things per station. Every label needs a `card` (a tour step).

## Common refusals from `docframes check`

- *"goes from floor A to floor B without a truck"*: the picture would hide a network cost. Use `ship`.
- *"its parts add up to ..."*: the amounts are wrong somewhere. Check the sheet, not the total.
- *"is still moving"*: two acts of one parcel overlap. Start the second later.
- *"no card explains it"*: add a tour step, or drop the label.
