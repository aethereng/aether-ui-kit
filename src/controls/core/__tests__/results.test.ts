import { describe, expect, it } from 'vitest'
import { copyFullValues, isNoise, largestOf, resultText } from '../results'

/* A computed result's text on screen: three figures, noise as 0, no `e`; and the copy that gives the
   full value back. */

describe('resultText rounds to three significant figures', () => {
  it('prints 19.35 as 19.4, and keeps a value already at three figures', () => {
    expect(resultText(19.35)).toBe('19.4')
    expect(resultText(46.9)).toBe('46.9')
    expect(resultText(-33.14)).toBe('-33.1')
    expect(resultText(1234.5)).toBe('1230')
  })

  it('prints a whole number and an exact zero plainly', () => {
    expect(resultText(12)).toBe('12')
    expect(resultText(0)).toBe('0')
    expect(resultText(-0)).toBe('0')
  })
})

describe('resultText with `column` prints a column to the last place of its largest value', () => {
  const column = (values: number[]) => values.map((v) => resultText(v, largestOf(values), { column: true }))

  it('prints -20.96 beside 46.8 as -21.0, where alone it prints -21', () => {
    const reactions = [-20.96, 33.1, 46.8]
    expect(reactions.map((v) => resultText(v, largestOf(reactions)))).toEqual(['-21', '33.1', '46.8'])
    expect(column(reactions)).toEqual(['-21.0', '33.1', '46.8'])
  })

  it('gives every value of a column the decimals of its largest, which keeps its three figures', () => {
    for (const values of [[46.8, -20, 3.14159, 0.004], [0.00123, -0.0005], [1234.5, -21, 7.5], [100, 2.5], [999.6, 1.25]]) {
      const texts = column(values)
      const decimals = texts.map((t) => (t.split('.')[1] ?? '').length)
      expect(new Set(decimals).size, texts.join(' ')).toBe(1)
      const top = values.findIndex((v) => Math.abs(v) === largestOf(values))
      expect(Number(texts[top]), texts.join(' ')).toBe(Number(resultText(values[top]!)))
    }
    expect(column([1234.5, -21, 7.5])).toEqual(['1230', '-20', '10'])
    expect(column([999.6, 1.25])).toEqual(['1000', '0'])
  })

  it('prints zero, noise and a value that rounds to zero as 0 at the column’s place, with no sign', () => {
    expect(column([46.8, 0, 1.388e-20, -0.04])).toEqual(['46.8', '0.0', '0.0', '0.0'])
  })

  it('shares the largest’s power of ten outside the plain range', () => {
    expect(column([123456, -45000])).toEqual(['1.23×10⁵', '-0.45×10⁵'])
    expect(column([1.2e-4, 3.4e-5, 0])).toEqual(['1.20×10⁻⁴', '0.34×10⁻⁴', '0'])
  })

  it('prints as alone where the column’s largest is 0 or not given', () => {
    expect([resultText(-20.96, 0, { column: true }), resultText(0, 0, { column: true })]).toEqual(['-21', '0'])
  })
})

describe('resultText prints noise as 0, judged against the largest value of the quantity', () => {
  it('prints 1.388e-20 beside 46.9 as 0', () => {
    expect(resultText(1.388e-20, 46.9)).toBe('0')
    expect(resultText(-1.388e-20, largestOf([46.9, -12, 1.388e-20]))).toBe('0')
  })

  it('prints the same value without a largest as a number, so the 0 comes from the noise rule', () => {
    expect(resultText(1.388e-20)).toBe('1.39×10⁻²⁰')
  })

  it('draws the line at a billionth of the largest: just under is 0, just over is a number', () => {
    expect(isNoise(0.99e-9, 1)).toBe(true)
    expect(isNoise(1.01e-9, 1)).toBe(false)
    expect(resultText(0.99e-9, 1)).toBe('0')
    expect(resultText(1.01e-9, 1)).toBe('1.01×10⁻⁹')
  })

  it('reads the largest size from a list, leaving out what is not finite', () => {
    expect(largestOf([3, -7.5, 2, Number.NaN, Number.POSITIVE_INFINITY])).toBe(7.5)
    expect(largestOf([])).toBe(0)
  })
})

describe('resultText prints no e on screen', () => {
  it('prints 0.00012 as 1.2×10⁻⁴', () => {
    expect(resultText(0.00012)).toBe('1.2×10⁻⁴')
  })

  it('prints plainly from 0.001 to 99 999, judged on the rounded value', () => {
    expect(resultText(0.001)).toBe('0.001')
    expect(resultText(0.0009996)).toBe('0.001')
    expect(resultText(0.000999)).toBe('9.99×10⁻⁴')
    expect(resultText(99900)).toBe('99900')
    expect(resultText(99999)).toBe('1×10⁵')
  })

  it('prints a large value and a negative one with a superscript power and no e', () => {
    expect(resultText(2.854e7)).toBe('2.85×10⁷')
    expect(resultText(-0.00004567)).toBe('-4.57×10⁻⁵')
    for (const v of [1e-30, 3.3e-12, 7.77e12, 1e300]) expect(resultText(v)).not.toMatch(/e/)
  })

  it('names what is not a number', () => {
    expect(resultText(Number.NaN)).toBe('NaN')
    expect(resultText(Number.POSITIVE_INFINITY)).toBe('∞')
    expect(resultText(Number.NEGATIVE_INFINITY)).toBe('-∞')
  })
})

describe('copyFullValues gives the full value of a shown result', () => {
  /** A line with two shown results, the selection set from one node and offset to another. */
  function page() {
    document.body.innerHTML =
      '<p id="line">Peak <data value="19.35">19.4</data> mm, residue <data value="1.388e-20">0</data> kN·m</p><p id="plain">No results here</p>'
    const line = document.getElementById('line')!
    const plain = document.getElementById('plain')!
    return { line, plain }
  }
  function select(from: Node, fromAt: number, to: Node, toAt: number): Selection {
    const s = document.getSelection()!
    s.removeAllRanges()
    const r = document.createRange()
    r.setStart(from, fromAt)
    r.setEnd(to, toAt)
    s.addRange(r)
    return s
  }
  function copyEvent() {
    const set: Record<string, string> = {}
    let prevented = false
    return {
      set,
      prevented: () => prevented,
      event: { clipboardData: { setData: (type: string, text: string) => void (set[type] = text) }, preventDefault: () => void (prevented = true) },
    }
  }

  it('copies a line with each shown value replaced by its full value', () => {
    const { line } = page()
    const c = copyEvent()
    const s = select(line, 0, line, line.childNodes.length)
    const before = document.body.innerHTML
    expect(copyFullValues(c.event, s)).toBe('Peak 19.35 mm, residue 1.388e-20 kN·m')
    expect(c.set['text/plain']).toBe('Peak 19.35 mm, residue 1.388e-20 kN·m')
    expect(c.prevented()).toBe(true)
    expect(document.body.innerHTML, 'the page is left as it was, its shown values included').toBe(before)
  })

  it('copies across lines, each line with its full values', () => {
    const { line, plain } = page()
    const c = copyEvent()
    const text = copyFullValues(c.event, select(line, 0, plain.firstChild!, 2))
    expect(text).toContain('19.35')
    expect(text).toContain('1.388e-20')
    expect(text).not.toContain('19.4 ')
    expect(text).toMatch(/No$/)
  })

  it('copies the full value of a selection inside one shown value, a part of it included', () => {
    const { line } = page()
    const shown = line.querySelector('data')!.firstChild!
    const c = copyEvent()
    expect(copyFullValues(c.event, select(shown, 1, shown, 3))).toBe('19.35')
  })

  it('leaves a selection with no shown value to the browser: nothing set, nothing prevented', () => {
    const { plain } = page()
    const c = copyEvent()
    expect(copyFullValues(c.event, select(plain.firstChild!, 0, plain.firstChild!, 10))).toBeNull()
    expect(c.set).toEqual({})
    expect(c.prevented()).toBe(false)
  })

  it('does nothing for an empty selection', () => {
    const { line } = page()
    const c = copyEvent()
    expect(copyFullValues(c.event, select(line, 0, line, 0))).toBeNull()
    expect(c.prevented()).toBe(false)
  })
})
