import type { AdjustSetting } from '../../pipeline/operations'
import type { EditPanel, PanelCommands } from './types'
import { createDescription } from '../dom'
import { Ruler } from '../ruler'
import { createChoice } from './choice'

type AdjustmentName = keyof AdjustSetting

const ADJUSTMENTS: readonly AdjustmentName[] = ['brightness', 'contrast']

/** Chooses between the brightness and the contrast, with a ruler for the one chosen. */
export function createAdjustPanel({ setAdjustment }: Pick<PanelCommands, 'setAdjustment'>): EditPanel {
  const createRuler = (name: AdjustmentName) => new Ruler(name, true, (value, released) => setAdjustment(name, value, released))
  const rulers = {
    brightness: createRuler('brightness'),
    contrast: createRuler('contrast'),
  }
  const unavailable = createDescription('adjust-unavailable')
  let chosen: AdjustmentName = 'brightness'

  const choice = createChoice(ADJUSTMENTS, 'adjust', { brightness: 'brightness', contrast: 'contrast' }, choose)

  function choose(name: AdjustmentName): void {
    chosen = name
    choice.press(name)
    for (const other of ADJUSTMENTS) {
      rulers[other].element.hidden = other !== name
    }
  }

  return {
    choice: choice.element,
    controls: [rulers.brightness.element, rulers.contrast.element],
    descriptions: [unavailable],
    icons: [
      [choice.buttons.brightness, 'brightness'],
      [choice.buttons.contrast, 'contrast'],
    ],
    focus: () => rulers[chosen].input.focus(),
    setLabels(labels) {
      choice.setLabels(labels)
      unavailable.textContent = labels.adjustUnavailable
      for (const name of ADJUSTMENTS) {
        rulers[name].setName(labels[name])
      }
    },
    show(open) {
      choose('brightness')
      choice.element.hidden = !open
      rulers.brightness.element.hidden = !open
    },
    status({ adjustments, finish }) {
      // A document in black and white has tones of its own, so brightness and contrast are not in effect
      const mono = finish.mode === 'mono'
      return {
        inUse: !mono && (adjustments.brightness !== 0 || adjustments.contrast !== 0),
        unavailable: mono ? unavailable : null,
      }
    },
    update({ adjustments, busy }) {
      for (const name of ADJUSTMENTS) {
        rulers[name].set(adjustments[name])
        rulers[name].setDisabled(busy)
      }
    },
  }
}
