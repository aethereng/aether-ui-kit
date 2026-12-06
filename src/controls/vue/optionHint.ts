/* An option's hint in the kit's Tooltip, or the option alone where it has none, so a group of options
 * (Chip, RadioGroup) draws both from one template. Tooltip's anchor is `display: contents`, so the
 * option stays the flex or grid item of its group either way; only a selector on its place among its
 * siblings (`:last-child`) sees the wrapper.
 *
 * What a hint reaches: a resting pointer and keyboard focus. A finger's tap on an option does what
 * the option does and opens no tip (Tooltip's rule for a trigger that is a control), so words a user
 * needs in order to choose belong in the label. */
import { h, type FunctionalComponent, type VNode } from 'vue'
import Tooltip from './Tooltip.vue'

export type HintPlacement = 'top' | 'bottom' | 'left' | 'right'

export const OptionHint: FunctionalComponent<{ text?: string; placement?: HintPlacement }> = (
  props,
  { slots },
) =>
  props.text
    ? h(
        Tooltip,
        { text: props.text, placement: props.placement ?? 'top' },
        { default: () => slots.default?.() },
      )
    : (slots.default?.() as VNode[] | undefined)

OptionHint.props = ['text', 'placement']
