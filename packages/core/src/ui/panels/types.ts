import type { AdjustSetting } from '../../pipeline/operations'
import type { PaperSize } from '../../processing/paper'
import type { RedactColor } from '../../processing/redact'
import type { FinishPanelSetting } from '../../tools/types'
import type { PaperPicIcons } from '../icons'
import type { PaperPicLabels } from '../labels'

/** What the panels can ask for. */
export interface PanelCommands {
  /** Changes the brightness or the contrast that Adjust shows. `released` once the user lets go of the ruler. */
  setAdjustment: (name: keyof AdjustSetting, value: number, released: boolean) => void
  /** Changes what Clean up shows. `released` once the user lets go of the ruler, or chooses a finish. */
  setFinish: (setting: Partial<FinishPanelSetting>, released: boolean) => void
  /** Chooses the paper that Straighten gives its result the proportions of. */
  setPaper: (size: PaperSize) => void
  /** Chooses the color that Redact covers with. */
  setRedaction: (color: RedactColor) => void
  /** Changes the text that Watermark shows, as the user types it. */
  setWatermark: (text: string) => void
}

/** What the panels show. A tool that is open may still change its part. */
export interface PanelState {
  adjustments: AdjustSetting
  busy: boolean
  finish: FinishPanelSetting
  paper: { size: PaperSize }
  redaction: { color: RedactColor }
  watermark: { text: string }
}

/** What the button of a tool says about its setting. */
export interface PanelStatus {
  /** Whether the setting is in effect, which a dot marks. */
  inUse: boolean
  /** Why the tool cannot open, as one of the `descriptions` of its panel, or `null` if it can. */
  unavailable: HTMLElement | null
}

/** What a tool puts in the edit bar while it is open. */
export interface EditPanel {
  /** A row of buttons, which takes the place of the name of the tool. */
  choice?: HTMLElement
  /** What goes between Cancel and Done, such as a ruler. */
  controls?: readonly HTMLElement[]
  /** Hidden texts that describe the button of the tool to screen readers. */
  descriptions?: readonly HTMLElement[]
  /** Takes the keyboard focus. */
  focus?: () => void
  /** Its buttons with an icon, and the name of their icon. */
  icons?: readonly [HTMLButtonElement, keyof PaperPicIcons][]
  setLabels: (labels: PaperPicLabels) => void
  /** Shows it as its tool opens, or hides it. */
  show: (open: boolean) => void
  /** Only for a tool whose setting stays in effect after it closes. */
  status?: (state: PanelState) => PanelStatus
  update: (state: PanelState) => void
}
