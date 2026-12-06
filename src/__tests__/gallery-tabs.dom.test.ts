// The tabs of each gallery section's Source & API panel, and what its API tab shows.
import { afterEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import GSection from '../gallery/GSection.vue'
import { COMPONENTS } from '../gallery/meta'

/* Three tabs fit one line of a 360 px phone; a tab for each of props, emits, slots and exposed members
 * would make up to six, which do not. So the API tab shows each list as a table of its own, one after
 * another, and this reads them back against the section's meta: a list the meta holds and the tab leaves
 * out, or a row it drops, fails here. The width itself is measured in a browser, in the round that
 * changed it. */

afterEach(() => {
  document.body.innerHTML = ''
})

const SOURCE = '<template>\n  <div />\n</template>\n<script setup lang="ts">\n</script>\n'

/** Each table's header cell, as a key of the meta, and the row count the meta gives it. */
const LISTS = { Prop: 'props', Emit: 'emits', Slot: 'slots', 'Via template ref': 'exposed' } as const

describe("each gallery section's Source & API tabs", () => {
  it('reads every section the gallery draws', () => {
    expect(COMPONENTS.length).toBeGreaterThan(30)
  })

  it.each(COMPONENTS.map((c) => [c.id, c] as const))('%s: three tabs at most, and the API tab draws every list of its meta', async (_id, meta) => {
    const w = mount(GSection, { props: { meta, source: SOURCE }, attachTo: document.body })
    const radios = () => w.findAll('.g-panel__bar [role="radio"]')
    const lists = Object.entries(LISTS).filter(([, key]) => (meta[key]?.length ?? 0) > 0)

    expect(radios().map((r) => r.text())).toEqual(lists.length ? ['Template', 'Script', 'API'] : ['Template', 'Script'])
    if (!lists.length) return

    await radios()[2]!.trigger('click')
    await nextTick()
    const tables = w.findAll('.g-api > table')
    expect(tables.map((t) => t.find('th').text())).toEqual(lists.map(([head]) => head))
    for (const [i, [head, key]] of lists.entries()) {
      expect(tables[i]!.findAll('tbody tr'), `${head} rows`).toHaveLength(meta[key]!.length)
    }
    w.unmount()
  })
})
