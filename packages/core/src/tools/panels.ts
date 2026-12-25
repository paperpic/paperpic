import type { Operation } from '../pipeline/operations'
import type { PanelDraft, PanelId, PanelOptions, PanelSettings, ToolId, ToolPanel } from './types'
import { adjustPanel } from './adjust'
import { finishPanel } from './finish'
import { watermarkPanel } from './watermark'

const PANELS: { readonly [Id in PanelId]: ToolPanel<PanelSettings[Id]> } = {
  adjust: adjustPanel,
  finish: finishPanel,
  watermark: watermarkPanel,
}

export function isPanelId(id: ToolId): id is PanelId {
  return id in PANELS
}

// TypeScript does not relate `tool` and `setting` while the id is generic, so these two functions do it
function draftOf<Id extends PanelId>(tool: Id, setting: PanelSettings[Id]): PanelDraft {
  return { tool, setting } as PanelDraft
}

function settingOf<Id extends PanelId>(draft: PanelDraft | null, id: Id): PanelSettings[Id] | null {
  return draft?.tool === id
    ? draft.setting as PanelSettings[Id]
    : null
}

/** The setting with the fields of `change` that have a value. */
function merge<Setting extends object>(setting: Setting, change: Partial<Setting>): Setting {
  const merged = { ...setting }
  for (const key in setting) {
    merged[key] = change[key] ?? setting[key]
  }
  return merged
}

/** What a tool shows as it opens, or `null` if it cannot open with these edits. */
export function openDraft<Id extends PanelId>(id: Id, edits: readonly Operation[], options: PanelOptions): PanelDraft | null {
  const panel = PANELS[id]
  return panel.available?.(edits) === false
    ? null
    : draftOf(id, panel.open?.(edits, options) ?? panel.current(edits))
}

/** A copy of the setting on display: the one that its open tool shows, or else the one in effect. */
export function shownSetting<Id extends PanelId>(id: Id, draft: PanelDraft | null, edits: readonly Operation[]): PanelSettings[Id] {
  return {
    ...(settingOf(draft, id) ?? PANELS[id].current(edits)),
  }
}

/**
 * Checks a change of a setting, and leaves it as the tool takes it.
 *
 * @throws {RangeError} If a value is not valid.
 */
export function checkSetting<Id extends PanelId>(id: Id, change: Partial<PanelSettings[Id]>): Partial<PanelSettings[Id]> {
  return PANELS[id].check(change)
}

/** The draft of an open tool after a change that `checkSetting()` has checked, or `null` if the tool is not open. */
export function changeDraft<Id extends PanelId>(id: Id, change: Partial<PanelSettings[Id]>, draft: PanelDraft | null): PanelDraft | null {
  const setting = settingOf(draft, id)
  return setting && draftOf(id, merge(setting, change))
}

/** The edit of a checked change while the tool is closed, or `null` if it changes nothing or the tool is not available. */
export function settingEdit<Id extends PanelId>(id: Id, change: Partial<PanelSettings[Id]>, edits: readonly Operation[], options: PanelOptions): Operation | null {
  const panel = PANELS[id]
  return panel.available?.(edits) === false
    ? null
    : panel.edit(merge(panel.current(edits), change), edits, options)
}

/** The edit that Done leaves, or `null` if it changes nothing. */
export function confirmDraft<Id extends PanelId>({ tool, setting }: PanelDraft<Id>, edits: readonly Operation[], options: PanelOptions): Operation | null {
  const panel: ToolPanel<PanelSettings[Id]> = PANELS[tool]
  return (panel.confirm ?? panel.edit)(setting, edits, options)
}

/** The edit with the tones of an open tool, even when they change nothing, or `null` if the tool changes no tones. */
export function draftTones<Id extends PanelId>({ tool, setting }: PanelDraft<Id>, edits: readonly Operation[], options: PanelOptions): Operation | null {
  const panel: ToolPanel<PanelSettings[Id]> = PANELS[tool]
  return panel.tones?.(setting, edits, options) ?? null
}
