/* The gallery pages of the Visualization group. meta.ts spreads these into COMPONENTS, so the rail, the pages and
 * gallery-api.test read them as any other; the rail sorts by name within a group, so where an entry sits here
 * moves nothing on the page. */
import type { CompMeta } from './meta'

export const VISUALIZATION_PAGES: CompMeta[] = [
  {
    id: 'network-graph',
    name: 'NetworkGraph',
    subpath: '@aether/ui-kit/viz/network-graph',
    group: 'Visualization',
    core: '@aether/ui-kit/viz/core',
    blurb: 'Force-directed graph over an SVG renderer.',
    detail:
      'A force-directed node graph: pan, zoom, and drag a node to place it. `nodeDown` reports the press on a node, the one that starts a drag included. The layout is a framework-free core, so the maths is usable without the component.',
    props: [
      {
        name: 'mapping',
        type: "'fit' | 'direct'?",
        note: "default 'fit', which refits every frame; 'direct' draws 1:1 so a drag tracks the cursor",
      },
      { name: 'nodes', type: 'GNode[]', note: '{ id, pos: number[], label?, color?, r? }' },
      { name: 'edges', type: 'GEdge[]', note: '{ a, b, w? }' },
      { name: 'width', type: 'number?' },
      { name: 'height', type: 'number?' },
      { name: 'running', type: 'boolean?', note: 'default true: the component owns the sim' },
      { name: 'selection', type: 'string | null?' },
      { name: 'neighbors', type: 'Set<string> | null?', note: 'emphasise a neighbourhood' },
      {
        name: 'zoomable',
        type: 'boolean?',
        note: 'default false: wheel/pinch zoom, from 0.25 to 6 times, background-drag pan. Off by default because a graph that eats the wheel is hostile inside a scrolling page.',
      },
    ],
    emits: [
      { name: 'nodeDown', type: '[id: string, x: number, y: number]', note: 'on the press, so the press that starts a drag fires it too' },
      {
        name: 'drag',
        type: '[id: string, x: number, y: number]',
        note: 'world coords: the view transform is already inverted, so a drag lands under the cursor at any zoom',
      },
      { name: 'zoom', type: '[k: number]', note: 'current scale, after every zoom' },
      {
        name: 'nodeHover',
        type: '[id: string, clientX: number, clientY: number]',
        note: 'on entry and on every move while it stays there. The kit does not own tooltip content; only you know what a node means, so you render the card.',
      },
      { name: 'nodeLeave', type: '[]' },
    ],
    exposed: [
      { name: 'zoomIn()', type: '() => void' },
      { name: 'zoomOut()', type: '() => void' },
      { name: 'zoomFit(pad?)', type: '(pad?: number) => void', note: 'scales the content box into the viewport; undoes a pan too' },
      { name: 'zoomAt(x, y, factor)', type: '(x, y, factor) => void', note: 'zoom about a point in viewBox coords' },
      { name: 'zoom', type: 'Ref<number>', note: 'the current scale' },
    ],
  },
  {
    id: 'gantt',
    name: 'Gantt',
    subpath: '@aether/ui-kit/viz/gantt',
    group: 'Visualization',
    core: '@aether/ui-kit/viz/core/gantt',
    blurb: 'Controlled timeline: lanes, spans, points and anchors in day-index space.',
    detail:
      'A timeline of bars in lanes. Drag to move, edge handles to resize, double-click a lane to create. It emits deltas in day indices and never touches dates, so the caller keeps its own calendar.',
    props: [
      {
        name: 'weekLabels',
        type: '{ day: number; label: string }[]?',
        note: 'a caption at each given day along the spine, the strip at the top',
      },
      { name: 'items', type: 'GanttItem[]', note: '{ id, start, end?, type, status, anchor? }' },
      { name: 'lanes', type: 'GanttLane[]', note: '{ type, name, color, wash }' },
      { name: 'ppd', type: 'number', note: 'pixels per day: the zoom control' },
      { name: 'ndays', type: 'number' },
      { name: 'currentDay', type: 'number | null?', note: 'draws the today marker' },
      { name: 'selection', type: 'string | null?' },
      { name: 'markers', type: '{ day, label }[]?', note: 'month lines' },
      { name: 'weekends', type: 'number[]?' },
      { name: 'weekdays', type: 'number[]?' },
    ],
    emits: [
      { name: 'select', type: '[id: string]' },
      {
        name: 'dragStart',
        type: '[id: string]',
        note: 'once, before the first move: snapshot here',
      },
      { name: 'move', type: '[id, start, end | null]' },
      { name: 'resize', type: "[id, edge: 'l' | 'r', value]" },
      {
        name: 'dragEnd',
        type: '[id: string]',
        note: 'once, when a moved gesture ends: persist here',
      },
      { name: 'newAt', type: '[day: number, type: string]' },
      {
        name: 'expandDay',
        type: '[day: { t: string; i: number } | null]',
        note: 'many one-day items on the same date; null closes the expansion',
      },
    ],
  },
  {
    id: 'legend',
    name: 'Legend',
    subpath: '@aether/ui-kit/viz/legend',
    group: 'Visualization',
    blurb: 'What the colour on a drawing means, for one field.',
    detail:
      'A ramp from the same colour list the drawing colours from, with the numbers the caller has formatted under it. A field that is zero everywhere or has no finite range has no ramp: `state` says which, and `note` is the sentence in its place, in the caller\'s words. A panel around it stays the caller\'s, and one legend is one field, so several stack. `rows` are line samples with their labels, for a LinePlot\'s lines: each style is drawn by the stroke the plot draws it with.',
    props: [
      { name: 'label', type: 'string', note: "the field's name" },
      { name: 'unit', type: 'string?', note: 'drawn apart from the name' },
      { name: 'stops', type: 'string?', note: 'the colour stops as CSS, as linear-gradient takes them; required unless `rows` are given' },
      { name: 'rows', type: 'readonly LegendRow[]?', note: "{ label, color, style }: a line sample and its label, drawn as LinePlot draws that style; `state` is read only without rows" },
      { name: 'ticks', type: 'readonly string[]?', note: 'text the caller has formatted, spread from the left end to the right end' },
      { name: 'state', type: "'ramp' | 'zero' | 'nonfinite'?", note: "default 'ramp'; the other two draw `note` and no bar" },
      { name: 'note', type: 'string?', note: 'the sentence for `zero` and `nonfinite`; without one the legend names the field and stops' },
      { name: 'noValueColor', type: 'string?', note: 'the colour the drawing gives a value the ramp cannot place, shown as a swatch' },
      { name: 'noValueKey', type: 'string?', note: 'the words beside that swatch under a ramp' },
    ],
  },
  {
    id: 'line-plot',
    name: 'LinePlot',
    subpath: '@aether/ui-kit/viz/line-plot',
    group: 'Visualization',
    core: '@aether/ui-kit/viz/core/plot',
    blurb: 'Lines of points against two axes, read by pointer, finger and keys.',
    detail:
      'Each series is its points in the order the line joins them, broken where a point is not a number. The axes hold the data and 0, their ends on clean ticks; `zero: false` holds the data alone and `range` fixes the ends. The mouse reads the nearest point and a click picks it; a finger scrubs across; the arrow keys walk the points series by series and Enter picks. The marker at `at` is the app\'s to move. Given `playhead`, a place along one series counted in points, the plot draws a playhead a person seeks as a v-model: a click or a mouse drag puts it on the nearest point of its series, a finger by a tap or a scrub, and the arrow keys, Home and End step it. The plot is then a slider. It fills its holder\'s width and redraws when that changes. A screen reader gets every point as a table.',
    props: [
      { name: 'series', type: 'readonly LineSeries[]', note: '{ id, label, points: { x, y }[], style?, color? }; a series without a colour takes the next of SERIES_COLORS' },
      { name: 'x', type: 'PlotAxisSpec', note: '{ label, unit?, range?, zero? }' },
      { name: 'y', type: 'PlotAxisSpec', note: '{ label, unit?, range?, zero? }' },
      { name: 'marks', type: 'readonly PlotMark[]?', note: '{ x, y, label }: a dot with its label' },
      { name: 'references', type: 'readonly PlotReference[]?', note: '{ y, label }: a line across' },
      { name: 'format', type: '(value: number) => string?', note: 'the text of a number on the ticks, in the tip and in the table; default String' },
      { name: 'height', type: 'number?', note: "in pixels; without it the height is the width over `aspect`; in the diagram variant the box's height, default 52" },
      { name: 'aspect', type: 'number?', note: 'width over height; default 1.6' },
      { name: 'at', type: 'PlotPlace | null?', note: '{ series, index }: where the marker stands, held by the app' },
      { name: 'playhead', type: 'number | null?', note: 'v-model:playhead; the place along `playheadSeries` in points, 2.5 halfway from the third to the fourth; null for none' },
      { name: 'playheadSeries', type: 'string?', note: 'the id of the series the playhead runs along; default the first' },
      { name: 'ariaLabel', type: 'string?', note: 'the plot\'s name and its table\'s caption; default "<y label> against <x label>"' },
      { name: 'noValue', type: 'string?', note: 'what the table says for a number that is not one; default "no value"' },
      { name: 'values', type: 'boolean?', note: "default false; prints each line's value at both ends and at its peak, the point of the largest size, beside a dot, in the kit's result figures; the hover read-out is unchanged" },
      { name: 'variant', type: "'line' | 'diagram'?", note: "default 'line'; 'diagram' is a member diagram with no axes: the label and unit above a box, the zero line across its middle, the area to zero tinted by sign; with values it prints the peak in the box, a larger dot in the peak tone with its value beside it in bold, and the two end values under the box, an end that is the peak in both places" },
    ],
    emits: [
      { name: 'read', type: '[place: PlotPlace | null]', note: 'the point under the pointer or reached by a key, or null' },
      { name: 'pick', type: '[place: PlotPlace]', note: 'a click, a finger\'s scrub, or Enter or Space on the point read' },
      { name: 'update:playhead', type: '[position: number]', note: 'the place sought, a whole number of points; the app moves the playhead by answering' },
    ],
    slots: [{ name: 'tip', type: '{ series, index, point, x, y }', note: 'the box beside the point read; `x` and `y` are its numbers as text with units' }],
  },
]
