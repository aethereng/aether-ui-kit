import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { declared, stylesOf } from './sfcRules'
import { SERIES_COLORS } from '../viz/core/plot'
import { kitSheet as kitCss } from './kitSheet'

/* The palette clears WCAG AA by a hair, and that is a design decision: `--aether-faint` was tuned
 * to land just over the 4.5 floor on `--aether-panel`, which is the tightest pairing the kit paints.
 * Measured at the time: 4.61 here, 4.61 and 4.94 in the two host palettes, 4.59 in a third. Nobody
 * has headroom.
 *
 * That is fine while nobody touches the greys. It stops being fine the moment someone nudges one for
 * aesthetic reasons, because the failure is invisible: the page still renders, nothing errors, and
 * only a contrast checker or a person who cannot read it finds out. This test is the tripwire.
 *
 * It reads the SHIPPED stylesheet, so editing ui-kit.css is what runs it. A copy of the values
 * kept here would drift and then guard nothing.
 */

const css = kitCss()

/** The `:root` block only; later blocks redefine tokens for other contexts. */
function rootTokens(): Record<string, string> {
  const root = /:root\s*\{([\s\S]*?)\n\}/.exec(css)
  if (!root) throw new Error('contrast: no :root block found in ui-kit.css')
  const out: Record<string, string> = {}
  for (const m of root[1]!.matchAll(/(--aether-[a-z0-9-]+)\s*:\s*([^;]+);/g))
    out[m[1]!] = m[2]!.trim()
  return out
}

const HEX = /^#([0-9a-f]{6})$/i
function luminance(hex: string): number {
  const m = HEX.exec(hex)
  if (!m) throw new Error(`contrast: expected a 6-digit hex, got "${hex}"`)
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(m[1]!.slice(i, i + 2), 16) / 255)
  const lin = [r!, g!, b!].map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * lin[0]! + 0.7152 * lin[1]! + 0.0722 * lin[2]!
}
function ratio(fg: string, bg: string): number {
  const [hi, lo] = [luminance(fg), luminance(bg)].sort((a, b) => b - a)
  return (hi! + 0.05) / (lo! + 0.05)
}

const tokens = rootTokens()
const t = (name: string) => {
  const v = tokens[name]
  if (!v) throw new Error(`contrast: ${name} is not defined on :root`)
  return v
}

/* The text ladder, over both surfaces the kit actually paints text on. `--aether-panel` is the one
 * that decides it: every one of these clears comfortably on `--aether-surface` and only just on
 * `--aether-panel`, so testing surface alone would pass while the real risk went unguarded. */
const TEXT = ['--aether-ink', '--aether-ink-soft', '--aether-faint'] as const
const GROUNDS = ['--aether-surface', '--aether-panel'] as const

describe('the kit palette clears WCAG AA', () => {
  for (const fg of TEXT)
    for (const bg of GROUNDS)
      it(`${fg} on ${bg}`, () => {
        const r = ratio(t(fg), t(bg))
        expect(
          r,
          `${fg} (${t(fg)}) on ${bg} (${t(bg)}) measures ${r.toFixed(2)}, under the 4.5 floor for ` +
            `normal-size text. Raising the text token is not automatically the fix; see the ladder ` +
            `test below, which a lone raise will invert.`,
        ).toBeGreaterThanOrEqual(4.5)
      })

  it('keeps the ladder monotonic, so a fix to one rung cannot invert another', () => {
    /* This is not theory. Raising `faint` alone to clear AA once made it HIGHER contrast than
     * `muted` in a host palette: the type hierarchy inverted, and the quietest text became the
     * loudest. Both tokens had to move together. Ordering is part of the contract. */
    const ground = t('--aether-panel')
    const ink = ratio(t('--aether-ink'), ground)
    const soft = ratio(t('--aether-ink-soft'), ground)
    const faint = ratio(t('--aether-faint'), ground)
    expect([ink, soft, faint]).toEqual([...[ink, soft, faint]].sort((a, b) => b - a))
    expect(ink).toBeGreaterThan(soft)
    expect(soft).toBeGreaterThan(faint)
  })

  it('reports how much headroom is left, so a near-miss is visible before it is a failure', () => {
    /* Deliberately not an assertion on the margin. The palette ships at ~0.1 over the floor by
     * design; failing on a thin margin would fail today. This prints it instead, so anyone editing
     * a grey sees what they are spending. */
    const rows = TEXT.flatMap((fg) =>
      GROUNDS.map((bg) => `${fg} on ${bg}: ${ratio(t(fg), t(bg)).toFixed(2)}`),
    )
    console.log('  contrast: ' + rows.join(' · '))
    expect(rows).toHaveLength(6)
  })
})

/* Badge paints its OWN ground, so its three semantic tones are read against `--aether-warm-ink`
 * rather than against the page. That is the whole reason it is filled: measured tone-on-page,
 * `--aether-warm` lands at 3.83 on `--aether-panel` and cannot be made to pass by tinting, because
 * a wash pulls the background toward the text. Filled removes the page from the calculation, which
 * is also what makes one badge safe in two host palettes with different surfaces.
 *
 * 11px at weight 650 is NORMAL text under WCAG ("large" starts at 18.66px bold); so the floor here
 * is 4.5, not 3.0. */
const FILLED_TONES = ['--aether-ok', '--aether-warm', '--aether-rose'] as const

describe('Badge tones clear WCAG AA', () => {
  for (const tone of FILLED_TONES)
    it(`${tone} against --aether-warm-ink`, () => {
      const r = ratio(t('--aether-warm-ink'), t(tone))
      expect(
        r,
        `Badge text on ${tone} (${t(tone)}) measures ${r.toFixed(2)}, under the 4.5 floor. The ` +
          `badge is filled precisely so this pairing is the only one that matters; if it fails, ` +
          `the tone itself is wrong, not the treatment.`,
      ).toBeGreaterThanOrEqual(4.5)
    })

  it('neutral stays readable without being filled', () => {
    // The quiet tone is the one that appears six-in-a-row, so it sits on panel with no fill of its own.
    expect(ratio(t('--aether-ink-soft'), t('--aether-panel'))).toBeGreaterThanOrEqual(4.5)
  })

  it('success is NOT the selection accent', () => {
    /* --aether-selected resolves to --aether-cool. A success badge in that colour would make
     * "this passed" and "this is selected" the same pixels: the failure that made Player stop
     * distinguishing two host apps, one level worse because these sit side by side in a row. */
    expect(t('--aether-ok')).not.toBe(t('--aether-cool'))
    expect(tokens['--aether-ok']).not.toContain('cool')
  })

  it('reports the tone headroom too', () => {
    const rows = FILLED_TONES.map((x) => `${x}: ${ratio(t('--aether-warm-ink'), t(x)).toFixed(2)}`)
    console.log('  badge tones: ' + rows.join(' · '))
    expect(rows).toHaveLength(3)
  })
})

/* The blocks above read ui-kit.css, which ships LIGHT tokens only; every dark theme lives in a
 * host. That gap is not theoretical: `--aether-ok` was added to the kit and the gallery's dark
 * theme did not get it, so a filled success badge rendered dark-green on dark ink at 2.84 while
 * every other tone still looked correct. Nothing in the kit could see it, because nothing in the
 * kit knows the theme exists.
 *
 * The gallery is the kit's own host, so its themes are testable here and stand in for the check
 * every other host owns for itself. A new tone token that a theme forgets now fails a test instead
 * of shipping. */
function themeTokens(selector: RegExp, from: string): Record<string, string> {
  /* All matches, not the first. The gallery's documentation also holds a `:root` block: the snippet
     showing a host how to remap tokens (`--aether-surface: var(--my-surface)`), which is not CSS that
     runs. When it shared a file with the themes, taking the first match silently read the example and
     reported every token as missing. Real theme blocks are the ones declaring literal colours. */
  const blocks = [...from.matchAll(selector)]
    .map((m) => m[1]!)
    .filter((body) => /:\s*#[0-9a-f]{3,8}/i.test(body))
  if (!blocks.length) throw new Error(`contrast: no literal-valued block matching ${selector}`)
  const out: Record<string, string> = {}
  for (const body of blocks)
    for (const m of body.matchAll(/(--aether-[a-z0-9-]+)\s*:\s*([^;]+);/g)) out[m[1]!] = m[2]!.trim()
  return out
}

const galleryCss = readFileSync(resolve(__dirname, '../gallery/styles/theme.css'), 'utf8')
const THEMES = {
  'gallery light': themeTokens(/\n:root\s*\{([\s\S]*?)\n\}/g, galleryCss),
  'gallery dark (timber)': themeTokens(/html\[data-theme='timber'\]\s*\{([\s\S]*?)\n\}/g, galleryCss),
}

/* Tokens resolve kit :root -> host :root -> theme block, so a theme only has to restate what it
   changes. Extracted as a pure function over a resolved map so the SAME logic can be run against
   deliberately broken maps below: a check nobody has ever seen fail is a check nobody knows works. */
function resolveTheme(theme: Record<string, string>): Record<string, string> {
  return { ...tokens, ...THEMES['gallery light'], ...theme }
}
function toneFailures(resolved: Record<string, string>): string[] {
  const ink = resolved['--aether-warm-ink']!
  return FILLED_TONES.filter((tone) => ratio(ink, resolved[tone]!) < 4.5)
}
function textFailures(resolved: Record<string, string>): string[] {
  return TEXT.filter((fg) => GROUNDS.some((bg) => ratio(resolved[fg]!, resolved[bg]!) < 4.5))
}

describe('every host theme carries the tone tokens it overrides', () => {
  for (const [name, theme] of Object.entries(THEMES)) {
    const resolved = resolveTheme(theme)

    it(`${name} defines --aether-ok`, () => {
      expect(
        theme['--aether-ok'] ?? THEMES['gallery light']['--aether-ok'],
        `${name} never sets --aether-ok, so it inherits the kit's light-theme green.`,
      ).toBeDefined()
    })

    it(`${name}: every filled tone clears AA`, () => {
      const bad = toneFailures(resolved)
      expect(
        bad,
        `In ${name}, ${bad.map((x) => `${x} (${resolved[x]}) = ${ratio(resolved['--aether-warm-ink']!, resolved[x]!).toFixed(2)}`).join(', ')} ` +
          `against ink ${resolved['--aether-warm-ink']}.`,
      ).toEqual([])
    })
  }
})

/* The text ladder again, in each host theme. The block at the top reads ui-kit.css alone, and a host
 * restates the ladder: the gallery's paper theme kept a faint the kit had raised, under 4.5:1 on both
 * grounds, while the kit's own test stayed green. Faint draws words a reader needs, such as a
 * calendar's weekdays and the days it borrows from the months beside it, so it takes the text floor. */
describe('every host theme draws its text at 4.5:1 or more', () => {
  for (const [name, theme] of Object.entries(THEMES)) {
    const resolved = resolveTheme(theme)

    it(`${name}: ink, ink-soft and faint on surface and panel`, () => {
      const rows = TEXT.flatMap((fg) =>
        GROUNDS.map((bg) => `${fg} on ${bg} ${ratio(resolved[fg]!, resolved[bg]!).toFixed(2)}`),
      )
      expect(textFailures(resolved), `${name}: ${rows.join(' · ')}`).toEqual([])
    })

    it(`${name}: the ladder runs ink, ink-soft, faint on the panel`, () => {
      const [ink, soft, faint] = TEXT.map((fg) => ratio(resolved[fg]!, resolved['--aether-panel']!))
      expect(ink).toBeGreaterThan(soft!)
      expect(soft).toBeGreaterThan(faint!)
    })
  }
})

/* PropertyEditor's error line is 12px text, on whichever ground a host sets the form: the surface or
 * the panel. Its colour is read from its rule and resolved through the theme, so the check follows the
 * rule. The line was drawn in `--aether-warm`, 3.83:1 on the light panel. */
function sheetOf(text: string): CSSStyleSheet {
  const el = document.createElement('style')
  el.textContent = text
  document.head.append(el)
  return el.sheet!
}
function resolveColour(value: string, map: Record<string, string>): string {
  let v = value.trim()
  for (let hop = 0; hop < 4 && v.startsWith('var('); hop++) v = map[v.slice(4, -1).trim()]!.trim()
  return v
}

describe('PropertyEditor’s error line draws at 4.5:1 or more on surface and panel', () => {
  const colour = declared(sheetOf(css), '.aether-property-editor__error')['color']!
  const maps: [string, Record<string, string>][] = [
    ['kit', tokens],
    ...Object.entries(THEMES).map(([name, theme]): [string, Record<string, string>] => [name, resolveTheme(theme)]),
  ]
  for (const [name, map] of maps)
    it(`${name}: ${colour}`, () => {
      const fg = resolveColour(colour, map)
      const rows = GROUNDS.map((bg) => `${fg} on ${bg} ${ratio(fg, map[bg]!).toFixed(2)}`)
      expect(GROUNDS.filter((bg) => ratio(fg, map[bg]!) < 4.5), rows.join(' · ')).toEqual([])
    })
})

/* A bare Badge has no ground of its own, so its words are measured against the page: each tone it draws, mixed toward the
 * ink by the share the theme sets, on the surface and the panel, in every theme. The tones and the share's token are read
 * from Badge.vue's rules, and each theme's share through the kit's :root and the host's, as the cascade resolves it. */
describe('a bare Badge’s words draw at 4.5:1 or more on surface and panel', () => {
  const badge = stylesOf('controls/vue/Badge.vue')
  const token = /^color-mix\(in srgb, var\(--aether-badge-tone\) var\((--aether-[a-z0-9-]+)\), var\(--aether-ink\)\)$/.exec(
    declared(badge, '.aether-badge--bare')['color']!,
  )?.[1]
  const shareIn = (map: Record<string, string>) => Number(/^(\d+)%$/.exec(map[token ?? ''] ?? '')?.[1])
  const resolved = Object.entries(THEMES).map(([name, theme]): [string, Record<string, string>] => [name, resolveTheme(theme)])
  const tones = Array.from(badge.cssRules)
    .filter((r): r is CSSStyleRule => r instanceof CSSStyleRule && r.selectorText.startsWith('.aether-badge--bare'))
    .map((r) => r.style.getPropertyValue('--aether-badge-tone').trim())
    .filter(Boolean)
  const mixed = (tone: string, ink: string, p: number) => {
    const ch = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
    const [a, b] = [ch(tone), ch(ink)]
    return '#' + a.map((v, i) => Math.round((v * p + b[i]! * (100 - p)) / 100).toString(16).padStart(2, '0')).join('')
  }
  const failuresIn = (name: string, map: Record<string, string>, p: number) =>
    tones.flatMap((tone) => {
      const fg = mixed(resolveColour(tone, map), resolveColour('var(--aether-ink)', map), p)
      return GROUNDS.filter((bg) => ratio(fg, map[bg]!) < 4.5).map((bg) => `${name}: ${tone} on ${bg}`)
    })
  /** In every theme, at the share it sets, or at `p` everywhere. */
  const failures = (p?: number) => resolved.flatMap(([name, map]) => failuresIn(name, map, p ?? shareIn(map)))
  /** The themes that draw less than the full tone where the full tone clears, or the full tone where it does not. */
  const offShare = (themes: [string, Record<string, string>][]) =>
    themes.filter(([name, map]) => (shareIn(map) === 100) !== (failuresIn(name, map, 100).length === 0)).map(([name]) => name)

  it('reads the share’s token and the five tones from the component, and a share from every theme', () => {
    expect(token).toBe('--aether-badge-bare-share')
    for (const [name, map] of resolved) expect([name, shareIn(map) > 0 && shareIn(map) <= 100]).toEqual([name, true])
    expect(tones).toEqual([
      'var(--aether-ink-soft)',
      'var(--aether-tone-success)',
      'var(--aether-tone-warning)',
      'var(--aether-tone-danger)',
      'var(--aether-tone-info)',
      'var(--aether-ink-soft)',
    ])
  })

  it('a link Button’s words, the primary tone at the same share, in every theme on both grounds', () => {
    const link = declared(sheetOf(readFileSync(resolve(__dirname, '../styles/button.css'), 'utf8')), '.aether-button--link')['color']
    const tone = /^color-mix\(in srgb, (var\(--aether-[a-z-]+\)) var\(--aether-badge-bare-share\), var\(--aether-ink\)\)$/.exec(link ?? '')?.[1]
    expect(tone, 'the rule mixes a tone toward the ink at the bare share').toBe('var(--aether-warm)')
    const failingAt = (p?: number) =>
      resolved.flatMap(([name, map]) => {
        const fg = mixed(resolveColour(tone!, map), resolveColour('var(--aether-ink)', map), p ?? shareIn(map))
        return GROUNDS.filter((bg) => ratio(fg, map[bg]!) < 4.5).map((bg) => `${name}: link on ${bg}`)
      })
    expect(failingAt(100).length, 'the negative arm: the tone at full strength falls under the floor somewhere').toBeGreaterThan(0)
    expect(failingAt()).toEqual([])
  })

  it('every tone, in every theme, on both grounds, at the share that theme sets', () => {
    expect(failures()).toEqual([])
  })

  it('sees a tone at full strength, under the floor on the light panel', () => {
    expect(failures(100)).toEqual([
      'gallery light: var(--aether-tone-warning) on --aether-panel',
      'gallery light: var(--aether-tone-info) on --aether-panel',
    ])
  })

  it('draws the full tone in every theme where it clears, and mixes toward the ink only where it does not', () => {
    expect(offShare(resolved)).toEqual([])
  })

  it('names a dark theme that keeps the default share, and a light theme set to the full tone', () => {
    const timber = Object.fromEntries(Object.entries(THEMES['gallery dark (timber)'] as Record<string, string>).filter(([k]) => k !== '--aether-badge-bare-share'))
    // each break is in place before the check runs: timber falls back to the kit's share, and light is at the full tone
    expect(shareIn(resolveTheme(timber))).toBe(shareIn(tokens))
    expect(shareIn(tokens)).toBeLessThan(100)
    expect(offShare([['timber at the default', resolveTheme(timber)]])).toEqual(['timber at the default'])
    const light = resolveTheme({ '--aether-badge-bare-share': '100%' })
    expect(shareIn(light)).toBe(100)
    expect(offShare([['light at the full tone', light]])).toEqual(['light at the full tone'])
  })
})

/* MUTATION FIXTURES: tests of the tests.
 *
 * Everything above is green, which proves the palette is currently fine and proves NOTHING about
 * whether the checks would notice if it stopped being fine. A loosened threshold, a regex that
 * quietly stops matching, a merge order that makes a lookup always find a default; each leaves the
 * whole file passing while guarding nothing. That is not hypothetical: the theme parser here DID
 * silently read App.vue's documentation snippet instead of its real `:root`, and reported every
 * token as missing rather than failing.
 *
 * So each fixture below takes the real inputs, breaks ONE thing the way it has actually broken in
 * this repo, and asserts the corresponding check fires. If a fixture ever goes green, the check it
 * names has stopped working. */
describe('the checks above have teeth', () => {
  it('the theme parser reads real CSS, not the documentation snippet', () => {
    /* The themes are read from styles/theme.css; the snippet showing a host how to remap tokens
     * (`--aether-surface: var(--my-surface)`) is in App.vue's template, and reading it made every token
     * look absent. A value that is a `var(--my-…)` here means the parser has drifted back onto the snippet. */
    const light = THEMES['gallery light']
    expect(light['--aether-surface']).toMatch(/^#[0-9a-f]{6}$/i)
    expect(Object.values(light).join(' ')).not.toContain('var(--my-')
  })

  it('fires when a dark theme forgets --aether-warm-ink', () => {
    /* The failure a consumer actually shipped: their ink resolved through a framework's automatic
     * on-primary, which derives from the LIGHT accent and gives near-white in every theme. Our own
     * timber theme is one deleted line from the same thing: measured, all three tones collapse to
     * roughly 2.0, which is worse than the consumer's 2.91/2.74/3.50. */
    const timber = { ...THEMES['gallery dark (timber)'] }
    delete timber['--aether-warm-ink']
    const bad = toneFailures(resolveTheme(timber))
    expect(bad).toEqual([...FILLED_TONES]) // all three tones
  })

  it('fires when a dark theme forgets to invert --aether-ok, and names only that tone', () => {
    /* The exact bug that shipped into the gallery: --aether-ok was added to the kit, timber never
     * got it, and a filled success badge rendered dark-green on dark ink at 2.84 while warm and
     * rose still looked correct. Asserting the OTHER two still pass is the point; a check that
     * failed everything here would pass this test while being useless. */
    const timber = { ...THEMES['gallery dark (timber)'], '--aether-ok': '#3f6b3a' }
    expect(toneFailures(resolveTheme(timber))).toEqual(['--aether-ok'])
  })

  it('fires when a grey is nudged back below the floor', () => {
    /* --aether-faint shipped at #8A857A before it was raised: 3.47 on surface and 2.77 on panel.
     * The tripwire above exists for exactly this edit, so it is worth proving it still catches it. */
    expect(textFailures({ ...tokens, '--aether-faint': '#8A857A' })).toEqual(['--aether-faint'])
  })

  it('does NOT fire on the real palette, so the fixtures fire only on the break', () => {
    // Without this, all four above would pass even if the checks returned "broken" unconditionally.
    expect(toneFailures(resolveTheme(THEMES['gallery dark (timber)']))).toEqual([])
    expect(textFailures(tokens)).toEqual([])
  })
})

describe('the tokens a host is expected to remap', () => {
  /* These default to another token rather than to a literal. That is what makes them free to
   * ignore (a host that never sets them sees exactly the previous appearance); so the defaults
   * are part of the contract and worth pinning. */
  it('--aether-selected defaults to the cool accent', () => {
    expect(tokens['--aether-selected']).toBe('var(--aether-cool)')
    expect(tokens['--aether-selected-wash']).toBe('var(--aether-cool-wash)')
  })

  it('--aether-control-font-size keeps the size controls shipped with', () => {
    expect(tokens['--aether-control-font-size']).toBe('12.5px')
  })
})

/* Checkbox lights in the two mark colours, so what it draws is read against the grounds it sits on. A
 * key at 16px is a graphic, whose floor is 3:1 (WCAG 1.4.11). The percentages are read out of the
 * component, so a retuned ring or dim is what these measure. */
const checkboxSheet = stylesOf('controls/vue/Checkbox.vue')
const offRule = declared(checkboxSheet, '.aether-checkbox__key')
const mixedRule = declared(checkboxSheet, '.aether-checkbox--mixed .aether-checkbox__key')

function percentIn(text: string | undefined, pattern: RegExp): number {
  const m = pattern.exec(text ?? '')
  if (!m) throw new Error(`contrast: ${pattern} is not in "${text}"`)
  return Number(m[1]) / 100
}
const RING_OF = /inset 0 0 0 1px color-mix[(]in srgb, var[(]--aether-ink[)] (\d+)%, transparent[)]/
const RING = percentIn(offRule['box-shadow'], RING_OF)
const MIXED_RING = percentIn(mixedRule['box-shadow'], RING_OF)
const DIM = {
  '--aether-mark-warm': percentIn(mixedRule['background'], /color-mix[(]in srgb, var[(]--aether-mark-warm[)] (\d+)%, var[(]--aether-surface[)][)]/),
  '--aether-mark-cool': percentIn(mixedRule['background'], /color-mix[(]in srgb, var[(]--aether-mark-cool[)] (\d+)%, var[(]--aether-surface[)][)]/),
}

/** A token's value, through any `var()` it is an alias of. */
function hexOf(map: Record<string, string>, name: string): string {
  const v = map[name]
  if (!v) throw new Error(`contrast: ${name} is not in this theme`)
  const alias = /^var[(](--aether-[a-z0-9-]+)[)]$/.exec(v)
  return alias ? hexOf(map, alias[1]!) : v
}

/** `share` of `a` over an opaque `b`, as color-mix in srgb and as a translucent ring both resolve. */
function mixed(a: string, b: string, share: number): string {
  const channel = (hex: string, i: number) => parseInt(HEX.exec(hex)![1]!.slice(i, i + 2), 16)
  return (
    '#' +
    [0, 2, 4]
      .map((i) => Math.round(share * channel(a, i) + (1 - share) * channel(b, i)))
      .map((c) => c.toString(16).padStart(2, '0'))
      .join('')
  )
}

const MARK_ENDS = ['--aether-mark-warm', '--aether-mark-cool'] as const

/** Every pairing of the key that falls under 3:1, named. The dimmed fill cannot hold it on its ground, so a key partly on
 *  has its ring for an edge, and the ring is measured as it is drawn, over that fill. */
function keyFailures(map: Record<string, string>, mixedRing = MIXED_RING): string[] {
  const out: string[] = []
  const under = (what: string, fg: string, bg: string) => {
    if (ratio(fg, bg) < 3) out.push(`${what} ${ratio(fg, bg).toFixed(2)}`)
  }
  const ink = hexOf(map, '--aether-ink')
  const dimmed = (end: (typeof MARK_ENDS)[number]) => mixed(hexOf(map, end), hexOf(map, '--aether-surface'), DIM[end])
  for (const ground of GROUNDS) {
    const g = hexOf(map, ground)
    under(`the well's ring on ${ground}`, mixed(ink, g, RING), g)
    for (const end of MARK_ENDS) {
      under(`${end} on ${ground}`, hexOf(map, end), g)
      under(`the ring over ${end} dimmed on ${ground}`, mixed(ink, dimmed(end), mixedRing), g)
    }
  }
  for (const end of MARK_ENDS) {
    under(`the dot on ${end}`, hexOf(map, '--aether-warm-ink'), hexOf(map, end))
    under(`the bar on ${end} dimmed`, ink, dimmed(end))
  }
  return out
}

describe('Checkbox clears 3:1 in every theme', () => {
  const themes: [string, Record<string, string>][] = [
    ['the kit fallback', tokens],
    ['gallery light', resolveTheme({})],
    ['gallery dark (timber)', resolveTheme(THEMES['gallery dark (timber)'])],
  ]

  it.each(themes)('%s', (_name, map) => {
    expect(keyFailures(map)).toEqual([])
  })

  it('reports its headroom', () => {
    const rows = themes.map(([name, map]) => {
      const low = Math.min(
        ...MARK_ENDS.flatMap((end) => [
          ...GROUNDS.map((g) => ratio(hexOf(map, end), hexOf(map, g))),
          ratio(hexOf(map, '--aether-warm-ink'), hexOf(map, end)),
        ]),
      )
      return `${name}: ${low.toFixed(2)}`
    })
    console.log('  checkbox lowest: ' + rows.join(' · '))
    expect(rows).toHaveLength(3)
  })

  it('reads the percentages it measures from the component', () => {
    for (const ring of [RING, MIXED_RING]) {
      expect(ring).toBeGreaterThan(0)
      expect(ring).toBeLessThanOrEqual(1)
    }
    for (const dim of Object.values(DIM)) {
      expect(dim).toBeGreaterThan(0)
      expect(dim).toBeLessThan(1)
    }
  })

  describe('and the check sees a theme that does not', () => {
    const light = resolveTheme({})
    const dark = resolveTheme(THEMES['gallery dark (timber)'])

    it('the dark theme’s bright ends carried onto a light ground', () => {
      const bad = keyFailures({ ...light, '--aether-mark-warm': '#e5a45f', '--aether-mark-cool': '#5fa4a0' })
      expect(bad.filter((b) => b.startsWith('--aether-mark-warm on')).length).toBe(2)
      expect(bad.filter((b) => b.startsWith('--aether-mark-cool on')).length).toBe(2)
    })

    it('a white dot on the bright ends', () => {
      const bad = keyFailures({ ...dark, '--aether-warm-ink': '#ffffff' })
      expect(bad.map((b) => b.split(' ').slice(0, 4).join(' '))).toEqual([
        'the dot on --aether-mark-warm',
        'the dot on --aether-mark-cool',
      ])
    })

    it('a ring as faint as a line', () => {
      /* The precondition is the real ring clearing, which the arm above it holds; this one moves the
       * ink towards the ground until the same percentage cannot clear. */
      const bad = keyFailures({ ...light, '--aether-ink': '#c8c4bb' })
      expect(bad.some((b) => b.startsWith("the well's ring on --aether-surface"))).toBe(true)
    })

    it('a key partly on whose ring is too faint to be its edge', () => {
      const bad = [light, dark].flatMap((map) => keyFailures(map, 0.05))
      expect(bad.length).toBeGreaterThan(0)
      expect(bad.every((b) => b.startsWith('the ring over'))).toBe(true)
    })
  })
})

describe('the mark tokens are free to ignore', () => {
  it('default to the accents, so a host’s theme carries them', () => {
    expect(tokens['--aether-mark-warm']).toBe('var(--aether-warm)')
    expect(tokens['--aether-mark-cool']).toBe('var(--aether-cool)')
  })
})

/* Button's warning and danger tones draw their words in the tone's own colour on the page, which is the pairing Badge avoids by
 * filling. So each state is read as the sheet draws it: the words' colour and the ground under them, a wash resolved over the
 * surface. Text, so the floor is 4.5. */
function kitSheet(): CSSStyleSheet {
  const el = document.createElement('style')
  el.textContent = css
  document.head.append(el)
  return el.sheet!
}
const sheet = kitSheet()

/** A colour the sheet writes, as hex: a token (through its aliases), a color-mix of a token with another or with transparent, or
 *  an rgba; anything translucent is laid over the surface. */
function paint(map: Record<string, string>, value: string): string {
  const v = value.trim()
  const alias = /^var[(](--aether-[a-z0-9-]+)[)]$/.exec(v)
  if (alias) return paint(map, map[alias[1]!] ?? '')
  if (HEX.test(v)) return v
  const mix = /^color-mix[(]in srgb, *var[(](--aether-[a-z0-9-]+)[)] +(\d+)%, *(transparent|var[(]--aether-[a-z0-9-]+[)])[)]$/.exec(v)
  if (mix) {
    const under = mix[3] === 'transparent' ? paint(map, 'var(--aether-surface)') : paint(map, mix[3]!)
    return mixed(paint(map, `var(${mix[1]})`), under, Number(mix[2]) / 100)
  }
  const rgba = /^rgba[(](\d+), *(\d+), *(\d+), *([\d.]+)[)]$/.exec(v)
  if (rgba) {
    const hex = '#' + [1, 2, 3].map((i) => Number(rgba[i]).toString(16).padStart(2, '0')).join('')
    return mixed(hex, paint(map, 'var(--aether-surface)'), Number(rgba[4]))
  }
  throw new Error(`contrast: cannot resolve the colour "${v}"`)
}

/** Each toned state: the rules whose declarations draw it, the later winning, as the cascade lays them for these selectors.
 *  A hover look is read inside `@media (hover: hover)`, the only place the sheet draws one. */
const HOVER = '(hover: hover)'
const TONED_STATES: [string, (string | [string, string])[]][] = [
  ['warning', ['.aether-button', '.aether-button--warning']],
  ['warning, hovered', ['.aether-button', '.aether-button--warning', ['.aether-button--warning:hover:not(:disabled)', HOVER]]],
  ['warning, on', ['.aether-button', '.aether-button--warning', '.aether-button--on', '.aether-button--on.aether-button--warning']],
  ['danger', ['.aether-button', '.aether-button--danger']],
  ['danger, hovered', ['.aether-button', '.aether-button--danger', ['.aether-button--danger:hover:not(:disabled)', HOVER]]],
  ['danger, on', ['.aether-button', '.aether-button--danger', '.aether-button--on', '.aether-button--on.aether-button--danger']],
]

function tonedFailures(map: Record<string, string>, rules = sheet): string[] {
  return TONED_STATES.flatMap(([state, selectors]) => {
    const read = (s: string | [string, string]) => (typeof s === 'string' ? declared(rules, s) : declared(rules, s[0], s[1]))
    const drawn = Object.assign({}, ...selectors.map(read)) as Record<string, string>
    const words = paint(map, drawn['color']!)
    const ground = paint(map, drawn['background'] ?? drawn['background-color']!)
    const r = ratio(words, ground)
    return r < 4.5 ? [`${state} ${r.toFixed(2)}`] : []
  })
}

describe('Button tones clear WCAG AA in every state', () => {
  const themes: [string, Record<string, string>][] = [
    ['the kit fallback', tokens],
    ['gallery light', resolveTheme({})],
    ['gallery dark (timber)', resolveTheme(THEMES['gallery dark (timber)'])],
  ]

  it.each(themes)('%s', (_name, map) => {
    expect(tonedFailures(map)).toEqual([])
  })

  it('sees warm words on the warm wash, which measure under the floor in the light palette', () => {
    /* The look this guards against: the hover keeping the tone's words over its own wash. Its precondition is the real sheet
     * passing, which the arm above holds. */
    const el = document.createElement('style')
    el.textContent = css + '\n@media (hover: hover) { .aether-button--warning:hover:not(:disabled) { color: var(--aether-warm); } }'
    document.head.append(el)
    expect(tonedFailures(tokens, el.sheet!).map((f) => f.split(' ').slice(0, 2).join(' '))).toEqual(['warning, hovered'])
    el.remove()
  })
})

/* A LINE IS A GRAPHIC, so its floor is 3:1 (WCAG 1.4.11), against both grounds a plot is set on, in
 * the kit's fallback palette and in each of the gallery's themes. The run is read from SERIES_COLORS
 * itself, so a colour added to it is held here without this file changing. The faint style is drawn
 * at part opacity on purpose and is not held to this floor; its points are in the plot's table. */
describe("LinePlot's series colours clear 3:1 as lines", () => {
  const palettes: Record<string, Record<string, string>> = {
    'kit fallback': tokens,
    ...Object.fromEntries(Object.entries(THEMES).map(([name, theme]) => [name, resolveTheme(theme)])),
  }
  const lineFailures = (run: readonly string[], p: Record<string, string>): string[] =>
    run.flatMap((v) => {
      const name = /^var\((--aether-[a-z0-9-]+)\)$/.exec(v)?.[1]
      if (!name) return [`${v} is not one theme token`]
      return GROUNDS.filter((bg) => ratio(p[name]!, p[bg]!) < 3).map((bg) => `${name} on ${bg} ${ratio(p[name]!, p[bg]!).toFixed(2)}`)
    })

  it('reads a run to check', () => {
    expect(SERIES_COLORS.length).toBeGreaterThan(1)
  })

  for (const [name, p] of Object.entries(palettes)) {
    it(`${name}: every colour of the run`, () => {
      expect(lineFailures(SERIES_COLORS, p)).toEqual([])
    })
  }

  it('sees a colour that fails, and a colour that is not a token', () => {
    /* The failing colour is set here, the faint the kit shipped before it was raised, so the arm does
     * not lean on a theme that is still wrong: it leaned on the gallery's paper theme until that was
     * raised too. */
    const light = { ...palettes['gallery light']!, '--aether-faint': '#8A857A' }
    expect(ratio(light['--aether-faint'], light['--aether-surface']!), 'precondition: it passes on the surface').toBeGreaterThanOrEqual(3)
    expect(lineFailures(['var(--aether-faint)'], light)).toEqual([
      `--aether-faint on --aether-panel ${ratio(light['--aether-faint']!, light['--aether-panel']!).toFixed(2)}`,
    ])
    expect(lineFailures(['#123456'], tokens)).toEqual(['#123456 is not one theme token'])
  })
})

/* The danger wash on the dark theme's surface. A wash is a tone laid thin over its ground, and a thin rose over the
 * timber theme's teal ground mixes to grey: rgba(224, 143, 164, 0.16) gave rgb(52, 50, 52), and a danger callout read as
 * a grey box. So the wash is composited on the theme's own surface, read from the theme, and must come out a rose of
 * some saturation, and a box set apart from the surface. */
describe('the dark theme’s danger wash reads as rose on its surface', () => {
  const RGBA = /^rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)$/
  const hexRgb = (hex: string) => [0, 2, 4].map((i) => parseInt(HEX.exec(hex)![1]!.slice(i, i + 2), 16))
  /** The wash laid over the ground, as the page paints it. */
  function composite(wash: string, ground: string): number[] {
    const m = RGBA.exec(wash)
    if (!m) throw new Error(`contrast: expected rgba(), got "${wash}"`)
    const a = Number(m[4])
    return hexRgb(ground).map((g, i) => Math.round(Number(m[i + 1]) * a + g * (1 - a)))
  }
  /** Hue in degrees and HSL saturation, 0 to 1. */
  function hueSat([r, g, b]: number[]): [number, number] {
    const max = Math.max(r!, g!, b!), min = Math.min(r!, g!, b!), d = max - min
    if (d === 0) return [0, 0]
    const h = max === r ? ((g! - b!) / d + 6) % 6 : max === g ? (b! - r!) / d + 2 : (r! - g!) / d + 4
    return [h * 60, d / (255 - Math.abs(max + min - 255))]
  }
  const toHex = (rgb: number[]) => '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('')
  /** Why a wash fails on a ground: not a rose (hue 320 to 360 or 0 to 15), too grey, or too close to the ground. */
  function washFailures(wash: string, ground: string): string[] {
    const rgb = composite(wash, ground)
    const [hue, sat] = hueSat(rgb)
    const out: string[] = []
    if (!(hue >= 320 || hue <= 15)) out.push(`hue ${hue.toFixed(0)}`)
    if (sat < 0.15) out.push(`saturation ${sat.toFixed(2)}`)
    if (ratio(toHex(rgb), ground) < 1.2) out.push(`apart ${ratio(toHex(rgb), ground).toFixed(2)}`)
    return out
  }
  const timber = resolveTheme(THEMES['gallery dark (timber)'])

  it('timber: the wash on the surface is a rose, set apart from it', () => {
    const wash = timber['--aether-rose-wash']!, ground = timber['--aether-surface']!
    expect(washFailures(wash, ground), `${wash} on ${ground} gives rgb(${composite(wash, ground).join(', ')})`).toEqual([])
  })

  it('sees the grey the old wash gave', () => {
    expect(composite('rgba(224, 143, 164, 0.16)', timber['--aether-surface']!)).toEqual([52, 50, 52])
    expect(washFailures('rgba(224, 143, 164, 0.16)', timber['--aether-surface']!)).toEqual(['hue 300', 'saturation 0.02'])
  })
})
