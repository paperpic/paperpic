import type { EditPanel, PanelCommands } from './types'
import { REDACT_COLORS } from '../../processing/redact'
import { createChoice } from './choice'

/** Chooses the color that Redact covers with. */
export function createRedactPanel({ setRedaction }: Pick<PanelCommands, 'setRedaction'>): EditPanel {
  const choice = createChoice(REDACT_COLORS, 'redact', {
    black: 'redactBlack',
    white: 'redactWhite',
  }, setRedaction)

  return {
    choice: choice.element,
    setLabels: choice.setLabels,
    show(open) {
      choice.element.hidden = !open
    },
    update: ({ redaction }) => choice.press(redaction.color),
  }
}
