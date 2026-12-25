import type { ToolId } from '../../tools/types'
import type { EditPanel, PanelCommands } from './types'
import { createAdjustPanel } from './adjust'
import { createFinishPanel } from './finish'
import { createPerspectivePanel } from './perspective'
import { createRedactPanel } from './redact'
import { createWatermarkPanel } from './watermark'

/** The panel of each tool that has something to choose. Any other tool only shows its name, and its corners if it has them. */
export function createPanels(commands: PanelCommands): Partial<Record<ToolId, EditPanel>> {
  return {
    adjust: createAdjustPanel(commands),
    finish: createFinishPanel(commands),
    perspective: createPerspectivePanel(commands),
    redact: createRedactPanel(commands),
    watermark: createWatermarkPanel(commands),
  }
}
