import type { EditPanel, PanelCommands } from './types'
import { PAPER_SIZES } from '../../processing/paper'
import { createChoice } from './choice'

/** Chooses the paper that Straighten gives its result the proportions of. */
export function createPerspectivePanel({ setPaper }: Pick<PanelCommands, 'setPaper'>): EditPanel {
  const choice = createChoice(PAPER_SIZES, 'paper', {
    auto: 'paperAuto',
    a4: 'paperA4',
    letter: 'paperLetter',
    card: 'paperCard',
  }, setPaper)

  return {
    choice: choice.element,
    setLabels: choice.setLabels,
    show(open) {
      choice.element.hidden = !open
    },
    update: ({ paper }) => choice.press(paper.size),
  }
}
