import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import FileDrop from '../FileDrop.vue'

/* FileDrop's calls into its own input, which jsdom can read with a spy: open() is the input's click, the one call a
 * browser opens a chooser for. The keys, the drop and the live region are read in a browser by
 * FileDrop.choose.browser.test.ts. */
describe('FileDrop', () => {
  it('opens the chooser through its own input’s click', () => {
    const w = mount(FileDrop, { props: { label: 'Open a model file' } })
    const click = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => {})
    try {
      ;(w.vm as unknown as { open: () => void }).open()
      expect(click).toHaveBeenCalledTimes(1)
      expect(click.mock.contexts[0]).toBe(w.find('input[type="file"]').element)
    } finally {
      click.mockRestore()
      w.unmount()
    }
  })
})
