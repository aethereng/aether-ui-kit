import { describe, it, expect } from 'vitest'
import { execFileSync } from 'node:child_process'
import { readFileSync, existsSync, globSync } from 'node:fs'
import { dirname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { COMPONENTS } from '../gallery/meta'

/* The package's PUBLIC CONTRACT, tested the way a consumer meets it.
 *
 * Both classes of bug below have already shipped here once. The exports map pointed at two
 * files that did not exist (an entry point that 404s for anyone importing the package
 * normally), and the CSS read three --aether-* tokens that no palette defined (so a themed
 * host silently got a light fallback in a dark app). Neither is visible to vue-tsc, eslint,
 * or any component test: they only surface when someone installs the thing. */

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'))
/* Every stylesheet the package ships: the shared CSS plus each component's scoped <style>.
 * Scanning only ui-kit.css produced a false "unused token" for everything a .vue file reads,
 * which is most of Player's surface. */
const shippedCss = (() => {
  const files = globSync('src/**/*.{css,vue}', { cwd: root, nodir: true }) as string[]
  return files
    .map((f) => {
      const text = readFileSync(resolve(root, f), 'utf8')
      if (!f.endsWith('.vue')) return text
      return Array.from(text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g), (m) => m[1]).join('\n')
    })
    .join('\n')
})()
const css = shippedCss

describe('exports map', () => {
  const entries = Object.entries(pkg.exports as Record<string, Record<string, string>>)

  it('declares subpaths', () => {
    expect(entries.length).toBeGreaterThan(0)
  })

  /* SCOPE, stated because the previous version of this block overstated it twice.
   *
   * This assertion checks the WORKSPACE and nothing else. Every target exists here by
   * construction, so passing it means only that the exports map has no typo -- it says nothing
   * about whether a consumer receives the file. Named accordingly.
   *
   * The assertion that sat below it, "ships every exported file inside the published files
   * globs", is GONE rather than fixed, and it is worth saying why. Its predicate filtered out
   * the negation patterns -- the only globs in `files` that can exclude anything -- and then
   * reduced each survivor to its first path segment, leaving `rel.startsWith('src')`. It
   * returned true for a __tests__ file, for a *.test.ts, and for a path not under src at all.
   * Measured 2026-08-25: with a subpath added pointing at a file the tarball does not contain,
   * all 91 tests in this file passed.
   *
   * Not replaced with a better predicate, because re-deriving npm's glob semantics by hand is
   * what produced the broken one. The only honest way to ask "is this file in the tarball" is to
   * pack and look, which is too slow for a unit test -- so the property moved to
   * scripts/check-exports.mjs (npm run check:exports), which packs, extracts, compares the
   * clean-clone tree a git dependency actually installs, and builds every subpath through the
   * installed package's own exports map. It runs nightly.
   *
   * An inert assertion beside a live one is worse than no assertion: it spends the credibility
   * the live one earned. */
  it.each(entries)('%s resolves in the workspace (a typo check, NOT a ship check)', (subpath, conditions) => {
    for (const [condition, target] of Object.entries(conditions)) {
      const abs = resolve(root, target)
      expect(existsSync(abs), `${subpath} [${condition}] -> ${target} does not exist`).toBe(true)
    }
  })

  it('declares no runtime dependencies', () => {
    // the kit's central promise; a stray dependency here is a breaking change for consumers
    expect(pkg.dependencies ?? {}).toEqual({})
  })

  it('keeps vue a peer dependency rather than a hard one', () => {
    expect(pkg.peerDependencies?.vue).toBeTruthy()
  })
})

describe('token contract', () => {
  /** every --aether-* the stylesheet READS */
  const read = new Set(Array.from(css.matchAll(/var\((--aether-[a-z0-9-]+)/g), (m) => m[1]!))
  /** every --aether-* the stylesheet DEFINES */
  const defined = new Set(Array.from(css.matchAll(/^\s*(--aether-[a-z0-9-]+)\s*:/gm), (m) => m[1]!))

  it('reads at least one token (guards against the regex silently matching nothing)', () => {
    expect(read.size).toBeGreaterThan(5)
    expect(defined.size).toBeGreaterThan(5)
  })

  it('defines every token it reads', () => {
    const missing = [...read].filter((t) => !defined.has(t))
    expect(missing, `read but never defined: ${missing.join(', ')}`).toEqual([])
  })

  it('reads every token it defines', () => {
    // a defined-but-unread token is dead weight a host still has to map
    const unused = [...defined].filter((t) => !read.has(t))
    expect(unused, `defined but never read: ${unused.join(', ')}`).toEqual([])
  })

  /* THE BUG THIS EXISTS FOR, and it shipped: ui-kit.css carried two unconditional
     `.aether-property-editor__buttons button` blocks, added in the same commit. The later won on
     source order, so the first block's radius, padding and its whole active state never rendered;
     and the enum group spent months looking like the tab strip it was not, the one control it must not be confused
     with. Nothing caught it: both blocks were valid CSS, both were right there in the file, and
     every test passed.

     The check is for the same PROPERTY declared twice for the same selector, not merely a repeated
     selector. Splitting a selector across two blocks is fine and the file does it deliberately
     (`__field label` sets typography in one place and flex layout in another); what is never fine
     is two values for one property, because one of them is a lie.

     Top-level rules only. Inside @media or @supports a second value IS the point. */
  it('never declares one property twice for the same selector', () => {
    const shared = readFileSync(resolve(root, 'src/styles/ui-kit.css'), 'utf8')
    // strip comments, then drop any at-rule block wholesale so its overrides are not compared
    const flat = shared.replace(/\/\*[\s\S]*?\*\//g, '')
    let depth = 0
    let topLevel = ''
    let atRuleDepth = -1
    for (let i = 0; i < flat.length; i++) {
      const ch = flat[i]!
      if (ch === '{') depth++
      else if (ch === '}') {
        depth--
        if (depth === atRuleDepth) atRuleDepth = -1
      }
      if (atRuleDepth === -1) {
        // entering an at-rule at this depth? swallow it until it closes
        const ahead = flat.slice(i, i + 9)
        if (ch === '@' && (ahead.startsWith('@media') || ahead.startsWith('@supports'))) {
          atRuleDepth = depth
        }
      }
      if (atRuleDepth === -1) topLevel += ch
    }

    const seen = new Map<string, Map<string, string>>()
    const clashes: string[] = []
    for (const m of topLevel.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const selector = m[1]!.trim().replace(/\s+/g, ' ')
      if (!selector || selector.startsWith('@')) continue
      const props = seen.get(selector) ?? new Map<string, string>()
      for (const decl of m[2]!.split(';')) {
        const [rawProp, ...rest] = decl.split(':')
        const prop = rawProp?.trim()
        if (!prop || !rest.length) continue
        const value = rest.join(':').trim()
        const prior = props.get(prop)
        if (prior !== undefined && prior !== value) {
          clashes.push(`${selector} { ${prop}: ${prior} } later overridden by { ${prop}: ${value} }`)
        }
        props.set(prop, value)
      }
      seen.set(selector, props)
    }
    expect(clashes, `silently overridden declarations:\n  ${clashes.join('\n  ')}`).toEqual([])
  })

  it('has no bare hex colours outside the fallback palette block', () => {
    // a hardcoded colour cannot be themed: this is how .aether-button--primary ended up
    // unreadable on a dark host
    const shared = readFileSync(resolve(root, 'src/styles/ui-kit.css'), 'utf8')
    const body = shared.slice(shared.indexOf('}', shared.indexOf(':root')))
    const hexes = body.match(/#[0-9a-fA-F]{3,8}\b/g) ?? []
    expect(hexes, `hardcoded colours outside :root: ${hexes.join(', ')}`).toEqual([])
  })

  /* Every component's own <style> block, not only ui-kit.css. Scoped to the component directories:
   * src/gallery is a host app that defines the tokens itself, so the colours in it are the host's.
   * The seed proves the scanner sees a hex before an empty result is read as a pass, and the length
   * check stops a glob that matches nothing from passing. */
  it('has no hex colours in any component <style> block', () => {
    const hexesIn = (text: string) =>
      Array.from(text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g), (m) =>
        Array.from(m[1]!.matchAll(/#[0-9a-fA-F]{3,8}\b/g), (h) => h[0]),
      ).flat()
    expect(hexesIn('<style>.a { color: #abc; }</style>')).toEqual(['#abc'])
    const components = globSync('src/{controls,viz,property-editor,records}/vue/**/*.vue', {
      cwd: root,
      nodir: true,
    }) as string[]
    expect(components.length, 'the component glob matched no .vue files').toBeGreaterThan(0)
    const found = components.flatMap((f) =>
      hexesIn(readFileSync(resolve(root, f), 'utf8')).map((h) => `${f} ${h}`),
    )
    expect(found, `hardcoded colours in component styles: ${found.join(', ')}`).toEqual([])
  })
})

describe('components that set their own dimensions state their own box model', () => {
  /* The kit ships no global reset on purpose; it must not impose one on a host. The cost is
   * that any rule setting an explicit width has to say what that width means, or it silently
   * depends on the host having a reset. The boolean switch did exactly that: 38x22 in the
   * gallery (which resets), 60x36 for anyone else, because it inherited the text-input
   * padding and border. */
  const shared = readFileSync(resolve(root, 'src/styles/ui-kit.css'), 'utf8')

  it('ships no global reset, so this file stays safe to import anywhere', () => {
    expect(/\*\s*\{[^}]*box-sizing/.test(shared)).toBe(false)
  })

  it('the boolean switch pins box-sizing, padding and border', () => {
    /* Reads Switch.vue rather than the shared sheet since 0.13.0: the pill moved out of
     * `.aether-property-editor__field input[type='checkbox']` and into its own component, because
     * the appearance existed only inside a form and a standalone toggle could not reach it. The
     * ASSERTION is unchanged and still load-bearing; the kit ships no global reset, so a control
     * declaring an explicit 38x22 must state its own box model or inherit a host's. */
    const sw = readFileSync(resolve(root, 'src/controls/vue/Switch.vue'), 'utf8')
    const rule = sw.slice(sw.indexOf('.aether-switch {'), sw.indexOf('}', sw.indexOf('.aether-switch {')))
    expect(rule, 'switch rule not found').toBeTruthy()
    for (const decl of ['box-sizing', 'padding', 'border']) {
      expect(rule.includes(decl), `switch must declare ${decl}`).toBe(true)
    }
  })

  /* A rule in this sheet that sizes text inputs must not size the switch or the checkbox: the
   * switch's knob is tuned to a 38x22 track, and a padding, a floor or a font size from a text
   * rule stretches the track without the knob. Asked of the browser's own selector matching, on
   * the parts as the kit renders them, alone and in the form and table that hold them, rather
   * than of a selector's text: a narrowed rule passes and a widened one fails, whatever it says. */
  const SIZES = /^(padding(-.+)?|min-height|min-block-size|font-size|font)$/
  const STATES = /:(hover|focus-visible|focus-within|focus|active)\b/g

  function sizingRules(css: string): { selector: string; props: string[] }[] {
    const style = document.createElement('style')
    style.textContent = css
    document.head.append(style)
    const out: { selector: string; props: string[] }[] = []
    const walk = (rules: CSSRuleList) => {
      for (const r of Array.from(rules)) {
        if (r instanceof CSSStyleRule) {
          const props = Array.from(r.style).filter((p) => SIZES.test(p))
          if (props.length) out.push({ selector: r.selectorText, props })
        } else if ('cssRules' in r) walk((r as CSSGroupingRule).cssRules)
      }
    }
    walk(style.sheet!.cssRules)
    style.remove()
    return out
  }

  /** A selector list split at its own commas, never at one inside :is(), :not() or :has(). */
  function topLevel(list: string): string[] {
    const parts: string[] = []
    let depth = 0
    let from = 0
    for (let i = 0; i < list.length; i++) {
      if (list[i] === '(') depth++
      else if (list[i] === ')') depth--
      else if (list[i] === ',' && depth === 0) {
        parts.push(list.slice(from, i))
        from = i + 1
      }
    }
    return [...parts, list.slice(from)]
  }

  /** Each sizing selector that reaches one of the elements; a selector this DOM cannot read fails. */
  function reaching(css: string, elements: Element[]): string[] {
    const hits: string[] = []
    for (const { selector } of sizingRules(css)) {
      for (const one of topLevel(selector)) {
        // a pressed or focused switch is the same box: read the rule as if the state held
        const plain = one.replace(STATES, '').replace(/::?[-\w]+(\([^)]*\))?$/, '').trim() || '*'
        if (elements.some((el) => el.matches(plain))) hits.push(one.trim())
      }
    }
    return hits
  }

  async function renderedParts() {
    const { mount } = await import('@vue/test-utils')
    const Switch = (await import('../controls/vue/Switch.vue')).default
    const Checkbox = (await import('../controls/vue/Checkbox.vue')).default
    const PropertyEditor = (await import('../property-editor/vue/PropertyEditor.vue')).default
    const RecordTable = (await import('../records/vue/RecordTable.vue')).default
    const { PARTS, UNITS, row } = await import('../records/core/__tests__/toy')
    const mounted = [
      mount(Switch, { props: { modelValue: false }, attachTo: document.body }),
      mount(Checkbox, { props: { modelValue: false, label: 'Tick' }, attachTo: document.body }),
      mount(PropertyEditor, {
        props: { fields: [{ key: 'on', type: 'boolean', label: 'On' }], modelValue: { on: true } },
        attachTo: document.body,
      }),
      mount(RecordTable, {
        props: { kind: PARTS, rows: [row('p1', { size: 0.01 })], units: UNITS, run: () => null, optionsOf: () => [] },
        attachTo: document.body,
      }),
    ]
    const elements = Array.from(document.querySelectorAll('.aether-switch, .aether-checkbox'))
    return { elements, unmount: () => mounted.forEach((w) => w.unmount()) }
  }

  it('no shared rule that sizes inputs reaches the switch or the checkbox', async () => {
    const { elements, unmount } = await renderedParts()
    try {
      const kinds = elements.map((e) => e.className.split(' ')[0])
      // the switch alone and in the form; the checkbox alone and in the table (row tick, head tick)
      expect(kinds.filter((k) => k === 'aether-switch').length).toBeGreaterThanOrEqual(2)
      expect(kinds.filter((k) => k === 'aether-checkbox').length).toBeGreaterThanOrEqual(3)
      expect(sizingRules(shared).length, 'no sizing rule read: the sheet did not parse').toBeGreaterThan(10)
      expect(reaching(shared, elements)).toEqual([])
    } finally {
      unmount()
    }
  })

  it('a sizing rule on a bare input would be caught', async () => {
    const { elements, unmount } = await renderedParts()
    try {
      expect(reaching(`${shared}\ninput { padding: 4px 8px; }`, elements)).toEqual(['input'])
      expect(reaching(`${shared}\n.aether-property-editor__field input:focus { min-height: 44px; }`, elements)).toEqual([
        '.aether-property-editor__field input:focus',
      ])
    } finally {
      unmount()
    }
  })
})

describe('interactive controls give feedback before they are clicked', () => {
  const shared = readFileSync(resolve(root, 'src/styles/ui-kit.css'), 'utf8')

  it.each([
    ['.aether-button', '.aether-button:hover'],
    ['.aether-chip', '.aether-chip:hover'],
    ['.aether-radiogroup--joined button', '.aether-radiogroup--joined button:hover'],
  ])('%s has a hover state', (_name, selector) => {
    expect(shared.includes(selector), `${selector} missing`).toBe(true)
  })

  it.each(['.aether-button:disabled', '.aether-chip:disabled', '.aether-radiogroup--joined button:disabled'])(
    '%s has a disabled state',
    (selector) => {
      // RadioGroup and Chip both take disabled options; without a rule it renders identically
      // to an enabled control, which is an API with no affordance behind it
      expect(shared.includes(selector), `${selector} missing`).toBe(true)
    },
  )
})

describe('the gallery only offers imports that are real', () => {
  /* The import block has a COPY BUTTON, so what it shows is not documentation: it is code someone
     pastes. It was built as `import ${name} from '${subpath}'` over the raw meta fields, which is
     right for a section covering one component and nonsense for one covering several:

         import TextField · NumberField · Select · Slider from '@aether/ui-kit/controls/text-field · …'

     A middot is not an import list and there is no single specifier for four paths. It was copied,
     which is exactly what the button is for. Sections with several components now carry an
     `imports` list, and this holds every line to being (a) a well-formed default import and (b) a
     subpath the exports map actually declares; so a typo or a new multi-component section cannot
     put an unusable line behind that button again. */
  const declared = new Set(Object.keys(pkg.exports as Record<string, unknown>))
  const lines = COMPONENTS.map((c) => ({ id: c.id, line: `import ${c.name} from '${c.subpath}'`, subpath: c.subpath }))

  it('finds import lines to check', () => {
    expect(lines.length).toBeGreaterThan(15)
  })

  it.each(lines)('$id: $line', ({ line, subpath }) => {
    expect(line, 'not a well-formed default import').toMatch(
      /^import [A-Z][A-Za-z0-9]* from '@aether\/ui-kit\/[a-z0-9/-]+'$/,
    )
    const key = subpath.replace('@aether/ui-kit', '.')
    expect(declared.has(key), `${key} is not in the exports map`).toBe(true)
  })
})

describe('every symbol a core module exports is reachable through the exports map', () => {
  /* The bug this exists for: `coerceNumberInput` and `numberStep` were documented as the public
     API for consumers writing their own numeric inputs, while missing from
     property-editor/core's barrel. The exports map declares only the barrel for that subpath and
     carries no wildcard, so the documented import failed with ERR_PACKAGE_PATH_NOT_EXPORTED --
     invisible to vue-tsc, eslint and every component test, because inside the package the symbol
     resolves fine by relative path.

     Stated as a rule rather than a list of expected names, so it also covers the next symbol
     someone adds: a symbol is reachable if its OWN module has an exports-map subpath, or if the
     barrel for its directory re-exports it. */
  const subpathTargets = new Set(
    Object.values(pkg.exports as Record<string, Record<string, string>>).flatMap((c) =>
      Object.values(c).map((t) => t.replace(/^\.\//, '')),
    ),
  )

  /* globSync returns platform separators -- on Windows every path came back with backslashes, so
     the /index.ts filter matched nothing and every module "failed". Normalise before comparing
     against package.json's forward-slash targets. */
  const coreModules = globSync('src/**/core/*.ts', { cwd: root, nodir: true })
    .map((f) => f.split(sep).join('/'))
    .filter((f) => !f.includes('__tests__') && !f.endsWith('.d.ts') && !f.endsWith('/index.ts'))

  it('finds core modules to check (guards against the glob silently matching nothing)', () => {
    expect(coreModules.length).toBeGreaterThan(3)
  })

  it.each(coreModules)('%s', (file) => {
    const dir = file.slice(0, file.lastIndexOf('/'))
    const barrelPath = `${dir}/index.ts`
    // a module with its own subpath (e.g. viz/core/gantt) is reachable directly
    if (subpathTargets.has(file)) return
    const barrel = readFileSync(resolve(root, barrelPath), 'utf8')
    const src = readFileSync(resolve(root, file), 'utf8')

    /* `core/` means framework-free, not public; those are different axes, and this test originally
     * conflated them. A module marked @internal is logic a component keeps to itself, and demanding
     * it be re-exported would force private helpers into the public API just to satisfy the check.
     * The marker has to be explicit: the invariant worth keeping is that a module intended as PUBLIC
     * is reachable, and intent that is never written down cannot be distinguished from an omission;
     * which is the exact bug this test was added to catch. */
    if (/@internal\b/.test(src)) return

    const exported = [
      ...Array.from(src.matchAll(/^export\s+(?:async\s+)?function\s+([A-Za-z_]\w*)/gm), (m) => m[1]!),
      ...Array.from(src.matchAll(/^export\s+(?:const|class)\s+([A-Za-z_]\w*)/gm), (m) => m[1]!),
      ...Array.from(src.matchAll(/^export\s+(?:type|interface)\s+([A-Za-z_]\w*)/gm), (m) => m[1]!),
    ]

    /* Parse the barrel's export LISTS into a set of names, rather than substring-matching the
       file. A first attempt used new RegExp(`\b${name}\b`) and matched nothing at all: inside a
       JS string or template literal, \b is the BACKSPACE escape, not a word boundary, so it
       searched for control characters and reported every symbol unreachable. A set of parsed
       names has no escaping to get wrong, and it also will not be fooled by a name that appears
       only in a comment. */
    const reexported = new Set(
      Array.from(barrel.matchAll(/export\s+(?:type\s+)?\{([^}]*)\}/g), (m) => m[1]!)
        .flatMap((inner) => inner.split(','))
        .map((n) => n.trim().split(/\s+as\s+/).pop()!.trim())
        .filter(Boolean),
    )
    const unreachable = exported.filter((name) => !reexported.has(name))
    expect(
      unreachable,
      `${file} exports ${unreachable.join(', ')} but ${barrelPath} does not re-export them, and ` +
        `the exports map has no wildcard; a consumer cannot import them at all`,
    ).toEqual([])
  })
})

describe('the small parts are worded for any app', () => {
  /* A part lifted out of two apps' copies keeps one app's vocabulary most easily in an example.
   * The seed proves the pattern sees the word before an empty result is read as a pass, and reading
   * a file that has moved fails, so a move cannot pass by reading nothing. */
  const APP_WORD = /\bsolv(?:e|es|er|ing)\b/i
  const LIFTED = [
    'src/controls/vue/composables.ts',
    'src/controls/vue/composables.d.ts',
    'src/controls/core/deferred.ts',
    'src/controls/core/dismiss.ts',
    'src/controls/core/player.ts',
    'src/controls/vue/Badge.vue',
    'src/controls/vue/ProgressOverlay.vue',
    'src/controls/vue/Gallery.vue',
    'src/controls/core/gallery.ts',
    'src/viz/vue/Legend.vue',
    'src/viz/core/plot.ts',
    'src/viz/vue/LinePlot.vue',
    'src/theme/core/theme.ts',
    'src/theme/vue/refs.ts',
  ]

  it('sees the word in a seeded line', () => {
    expect('a flag from a raw one ("a solve is running")').toMatch(APP_WORD)
  })

  it.each(LIFTED)('%s names no solve', (file) => {
    expect(readFileSync(resolve(root, file), 'utf8')).not.toMatch(APP_WORD)
  })

  it('nor does the README, past the one sentence about the problems the kit solves', () => {
    const readme = readFileSync(resolve(root, 'README.md'), 'utf8').replace('the problems it solves', '')
    expect(readme.length, 'precondition: the README was read').toBeGreaterThan(1000)
    expect(readme).not.toMatch(APP_WORD)
  })
})

describe('no tracked file names an app the kit is used by', () => {
  /* The repo is public and reads for a stranger, so a reason in it is stated generally. The names are
   * assembled here so this file does not match itself. `git grep` exits 1 for no match, which comes
   * back as an empty list; any other failure throws, so a grep that could not run does not read as a
   * clean repo. Its population is whatever git tracks, so a new file needs no listing. */
  const tracked = (pattern: string): string[] => {
    try {
      return execFileSync('git', ['grep', '-I', '-i', '-l', '-E', pattern], { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean)
    } catch (e) {
      if ((e as { status?: number }).status === 1) return []
      throw e
    }
  }

  it('sees a word that is there', () => {
    expect(tracked('aether-progress-overlay__scrim')).toContain('src/controls/vue/ProgressOverlay.vue')
  })

  it('returns nothing for a word that is nowhere', () => {
    expect(tracked(['no', 'such', 'word', 'anywhere'].join('-'))).toEqual([])
  })

  it('finds neither name', () => {
    expect(tracked(['qui' + 'ntus', 'et' + 'ere'].join('|'))).toEqual([])
  })
})
