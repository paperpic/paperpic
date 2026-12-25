import type { EditPanel, PanelCommands } from './types'
import { FINISH_MODES } from '../../pipeline/operations'
import { Ruler } from '../ruler'
import { createChoice } from './choice'

/** Chooses the finish, with a ruler for the sensitivity of black and white. */
export function createFinishPanel({ setFinish }: Pick<PanelCommands, 'setFinish'>): EditPanel {
  const ruler = new Ruler('finishSensitivity', false, (sensitivity, released) => setFinish({ sensitivity }, released))
  const choice = createChoice(FINISH_MODES, 'finish', {
    original: 'finishOriginal',
    gray: 'finishGray',
    mono: 'finishMono',
  }, mode => setFinish({ mode }, true))

  return {
    choice: choice.element,
    controls: [ruler.element],
    focus() {
      const target = ruler.input.disabled
        ? choice.element.querySelector<HTMLButtonElement>('[aria-pressed="true"]')
        : ruler.input
      target?.focus()
    },
    setLabels(labels) {
      choice.setLabels(labels)
      ruler.setName(labels.finishSensitivity)
    },
    show(open) {
      choice.element.hidden = !open
      ruler.element.hidden = !open
    },
    status: ({ finish }) => ({ inUse: finish.mode !== 'original', unavailable: null }),
    update({ busy, finish }) {
      choice.press(finish.mode)
      choice.setDisabled(busy)
      ruler.set(finish.sensitivity)
      ruler.setDisabled(busy || finish.mode !== 'mono')
    },
  }
}
