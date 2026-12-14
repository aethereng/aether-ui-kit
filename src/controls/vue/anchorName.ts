/* One trigger can anchor more than one surface: a Tooltip and a Menu on one button. `anchor-name` takes
 * a list, so each surface adds its own name to the trigger's list. Setting the property would take the
 * other surface's name away, and that surface would fall back to the corner of the viewport. */
export function addAnchorName(el: HTMLElement, name: string): void {
  const names = el.style
    .getPropertyValue('anchor-name')
    .split(',')
    .map((n) => n.trim())
    .filter((n) => n !== '' && n !== 'none')
  if (!names.includes(name)) el.style.setProperty('anchor-name', [...names, name].join(', '))
}
