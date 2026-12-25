import type { EditPanel, PanelCommands } from './types'
import { WATERMARK_MAX_LENGTH } from '../../pipeline/watermark'
import { createElement } from '../dom'

/** The key code of a key press that an input method takes as part of a composition. */
const COMPOSITION_KEY_CODE = 229

/** Holds the text of the watermark in a field. */
export function createWatermarkPanel({ setWatermark }: Pick<PanelCommands, 'setWatermark'>): EditPanel {
  const field = createElement('input', 'paperpic-edit-field')
  field.dataset.paperpicControl = 'watermarkText'
  field.type = 'text'
  field.maxLength = WATERMARK_MAX_LENGTH
  field.autocomplete = 'off'
  // The text sets its own direction, as the watermark takes it, so a text such as "Hi!" reads the same in a page right
  // to left
  field.dir = 'auto'
  field.enterKeyHint = 'done'
  field.addEventListener('input', () => setWatermark(field.value))
  // The keys type here, so + does not zoom and Ctrl+Z undoes the typing. Enter and Esc go on, to close the tool,
  // except while they confirm or cancel a composition, such as Japanese text. Safari reports the Enter that confirms
  // one as not composing, with the key code 229 of a composition
  field.addEventListener('keydown', (event) => {
    if ((event.key !== 'Enter' && event.key !== 'Escape') || event.isComposing || event.keyCode === COMPOSITION_KEY_CODE) {
      event.stopPropagation()
    }
  })

  return {
    controls: [field],
    /** Selects the text too, so typing replaces it. */
    focus() {
      field.focus()
      field.select()
    },
    setLabels(labels) {
      field.setAttribute('aria-label', labels.watermarkText)
      field.placeholder = labels.watermarkHint
    },
    show(open) {
      field.hidden = !open
    },
    status: ({ watermark }) => ({ inUse: watermark.text.trim() !== '', unavailable: null }),
    update({ busy, watermark }) {
      // Only a text from elsewhere, such as `setWatermark()`, changes the field, so the caret stays where the user types
      if (field.value !== watermark.text) {
        field.value = watermark.text
      }
      field.disabled = busy
    },
  }
}
