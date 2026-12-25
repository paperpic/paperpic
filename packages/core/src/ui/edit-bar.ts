import type { Tool, ToolAction, ToolId } from '../tools/types'
import type { PaperPicIcons } from './icons'
import type { PaperPicLabels } from './labels'
import type { EditPanel, PanelCommands, PanelState } from './panels/types'
import { attachRovingFocus, createButton, nameButton, setIcon } from './button'
import { createDescription, createElement, identify, setDisabled } from './dom'
import { DEFAULT_ICONS } from './icons'
import { createPanels } from './panels'

/** What the edit bar can ask for. It only reaches the viewer through these. */
export interface EditBarCommands extends PanelCommands {
  apply: () => void
  cancel: () => void
  cancelTool: () => void
  confirmTool: () => void
  redo: () => void
  runTool: (run: ToolAction['run']) => void
  undo: () => void
  zoomIn: () => void
  zoomOut: () => void
}

/** What the edit bar shows. */
export interface EditBarState extends PanelState {
  canApply: boolean
  /** Whether Done can keep what the open tool shows. */
  canConfirm: boolean
  /** Whether a tool with its own selection can open. A preview in progress prevents it. */
  canOpenTool: boolean
  canRedo: boolean
  canUndo: boolean
  canZoomIn: boolean
  canZoomOut: boolean
  /** What the open tool asks of the user, or `null` if it asks nothing. */
  hint: string | null
}

/** Creates a dot that marks a button whose setting is in effect. */
function createDot(): HTMLElement {
  const dot = createElement('span', 'paperpic-edit-dot')
  dot.hidden = true
  return dot
}

/**
 * The controls of the edit mode, in a card at the bottom with two rows of fixed height, or one on a wide viewer.
 * Above, the tools, and below, Cancel, Undo, Redo and Apply. An open tool replaces them with its panel: its controls
 * above, and below its own Cancel, what it chooses and Done.
 */
export class EditBar {
  readonly element: HTMLElement
  private readonly controls: HTMLElement
  private readonly toolControls: HTMLElement
  private readonly corners: HTMLElement
  private readonly hint: HTMLElement
  private readonly title: HTMLElement
  private readonly panels: Partial<Record<ToolId, EditPanel>>
  private readonly inUse: HTMLElement
  private readonly confirmation: HTMLElement
  private readonly message: HTMLElement
  private readonly toolButtons: { button: HTMLButtonElement, id: ToolAction['id'], tool: Tool }[] = []
  private readonly cancelToolButton: HTMLButtonElement
  private readonly confirmToolButton: HTMLButtonElement
  private readonly zoomInButton: HTMLButtonElement
  private readonly zoomOutButton: HTMLButtonElement
  private readonly cancelButton: HTMLButtonElement
  private readonly undoButton: HTMLButtonElement
  private readonly redoButton: HTMLButtonElement
  private readonly applyButton: HTMLButtonElement
  private readonly applyText: HTMLElement
  private readonly keepButton: HTMLButtonElement
  private readonly discardButton: HTMLButtonElement
  /** The buttons with an icon, and the name of their icon. */
  private readonly iconButtons: [HTMLButtonElement, keyof PaperPicIcons][]
  private readonly fixTabOrder: () => void
  private labels: PaperPicLabels
  private activeTool: Tool | null = null
  private canApply = false
  private busy = false

  constructor(commands: EditBarCommands, tools: readonly Tool[], labels: PaperPicLabels, icons: PaperPicIcons = DEFAULT_ICONS) {
    this.labels = labels
    this.panels = createPanels(commands)
    const panels = Object.values(this.panels)
    this.element = createElement('div', 'paperpic-edit-bar')
    this.element.hidden = true

    this.controls = createElement('div', 'paperpic-edit-controls')
    this.controls.setAttribute('role', 'toolbar')

    this.cancelButton = createButton('cancel', () => this.requestCancel(commands))
    this.undoButton = createButton('undo', commands.undo)
    this.redoButton = createButton('redo', commands.redo)
    this.applyButton = createButton('apply', commands.apply, 'paperpic-button paperpic-button-primary')
    this.applyText = document.createElement('span')
    this.applyButton.append(this.applyText)

    const toolGroup = createElement('div', 'paperpic-edit-tools')
    const toolIcons: [HTMLButtonElement, keyof PaperPicIcons][] = []
    for (const tool of tools) {
      for (const action of tool.actions) {
        const button = createButton(action.id, () => commands.runTool(action.run))
        if (this.panels[tool.id]?.status) {
          button.append(createDot())
        }
        this.toolButtons.push({ tool, id: action.id, button })
        toolIcons.push([button, action.icon ?? action.id])
        toolGroup.append(button)
      }
    }

    const history = createElement('div', 'paperpic-edit-history')
    history.append(this.undoButton, this.redoButton)

    this.controls.append(this.cancelButton, toolGroup, history, this.applyButton)

    this.toolControls = createElement('div', 'paperpic-edit-tool')
    this.toolControls.setAttribute('role', 'group')
    this.toolControls.hidden = true
    this.cancelToolButton = createButton('cancelTool', commands.cancelTool)
    this.confirmToolButton = createButton('confirm', commands.confirmTool, 'paperpic-button paperpic-button-primary')

    const panel = createElement('div', 'paperpic-edit-panel')
    this.corners = createElement('div', 'paperpic-edit-corners')
    this.hint = createElement('span', 'paperpic-edit-message')
    this.zoomOutButton = createButton('zoomOut', commands.zoomOut)
    this.zoomInButton = createButton('zoomIn', commands.zoomIn)
    this.corners.append(this.hint, this.zoomOutButton, this.zoomInButton)
    panel.append(this.corners, ...panels.flatMap(({ controls = [] }) => controls))

    const choice = createElement('div', 'paperpic-edit-choice')
    this.title = createElement('span', 'paperpic-edit-title')
    choice.append(this.title, ...panels.flatMap(({ choice: element }) => element ?? []))

    this.toolControls.append(this.cancelToolButton, panel, choice, this.confirmToolButton)

    this.iconButtons = [
      [this.cancelButton, 'cancel'],
      ...toolIcons,
      [this.undoButton, 'undo'],
      [this.redoButton, 'redo'],
      [this.applyButton, 'apply'],
      [this.cancelToolButton, 'cancel'],
      [this.confirmToolButton, 'apply'],
      [this.zoomOutButton, 'zoomOut'],
      [this.zoomInButton, 'zoomIn'],
      ...panels.flatMap(({ icons = [] }) => icons),
    ]

    identify(this.hint, 'hint')
    this.confirmation = createElement('div', 'paperpic-edit-confirmation')
    // A group and not a dialog: the question takes the place of the bar, and the rest of the viewer stays usable.
    // Screen readers read its name, the question, as the focus enters it
    this.confirmation.setAttribute('role', 'group')
    this.confirmation.hidden = true
    this.message = createElement('span', 'paperpic-edit-message')
    identify(this.message, 'question')
    this.confirmation.setAttribute('aria-labelledby', this.message.id)
    this.keepButton = createButton('keepEditing', () => this.closeConfirmation(), 'paperpic-button paperpic-button-text')
    this.discardButton = createButton('discard', () => {
      this.closeConfirmation()
      commands.cancel()
    }, 'paperpic-button paperpic-button-text paperpic-button-danger')
    this.confirmation.append(this.message, this.keepButton, this.discardButton)

    // Esc inside the question means "keep editing", and must not reach the viewer
    this.confirmation.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        this.closeConfirmation()
      }
    })

    this.inUse = createDescription('in-use')

    this.element.append(this.controls, this.toolControls, this.confirmation, this.inUse, ...panels.flatMap(({ descriptions = [] }) => descriptions))

    this.fixTabOrder = attachRovingFocus(this.controls, () => [
      this.cancelButton,
      ...this.toolButtons.map(({ button }) => button),
      this.undoButton,
      this.redoButton,
      this.applyButton,
    ])
    this.fixTabOrder()
    this.setLabels(labels)
    this.setIcons(icons)
    this.setActiveTool(null)
  }

  /** Updates the icons. */
  setIcons(icons: PaperPicIcons): void {
    for (const [button, name] of this.iconButtons) {
      setIcon(button, icons[name])
    }
  }

  /** Updates the texts. */
  setLabels(labels: PaperPicLabels): void {
    this.labels = labels
    this.controls.setAttribute('aria-label', labels.editBar)
    nameButton(this.cancelToolButton, labels.cancelTool)
    nameButton(this.confirmToolButton, labels.confirm)
    nameButton(this.zoomInButton, labels.zoomIn)
    nameButton(this.zoomOutButton, labels.zoomOut)
    this.inUse.textContent = labels.inUse
    for (const panel of Object.values(this.panels)) {
      panel.setLabels(labels)
    }
    this.nameTool()
    nameButton(this.cancelButton, labels.cancel)
    nameButton(this.undoButton, labels.undo)
    nameButton(this.redoButton, labels.redo)
    nameButton(this.applyButton, labels.apply)
    this.applyText.textContent = labels.apply
    for (const { id, button } of this.toolButtons) {
      nameButton(button, labels[id])
    }
    this.message.textContent = labels.discardQuestion
    this.keepButton.textContent = labels.keepEditing
    this.discardButton.textContent = labels.discard
  }

  /** Chooses which tools appear. */
  setTools(ids: readonly ToolId[]): void {
    for (const { tool, button } of this.toolButtons) {
      button.hidden = !ids.includes(tool.id)
    }
    this.fixTabOrder()
  }

  /** Shows the panel of an open tool, or the usual controls with `null`. */
  setActiveTool(tool: Tool | null): void {
    this.activeTool = tool
    this.toolControls.hidden = tool === null
    this.controls.hidden = tool !== null || !this.confirmation.hidden
    this.corners.hidden = tool?.activate === undefined
    for (const panel of Object.values(this.panels)) {
      panel.show(false)
    }
    this.openPanel?.show(true)
    this.title.hidden = this.openPanel?.choice !== undefined
    this.nameTool()
  }

  /** Shows what the open tool asks of the user, or nothing with `null`. */
  setHint(text: string | null): void {
    this.hint.textContent = text
  }

  /** Shows or hides the bar. Hiding it closes any open question. */
  setVisible(visible: boolean): void {
    this.element.hidden = !visible
    if (!visible) {
      this.closeConfirmation(false)
    }
  }

  /** Updates what the buttons allow, and what the panel of an open tool shows. */
  update(state: EditBarState): void {
    const { canUndo, canRedo, canApply, canConfirm, busy, canOpenTool, hint } = state
    this.canApply = canApply
    this.busy = busy
    setDisabled(this.undoButton, busy || !canUndo)
    setDisabled(this.redoButton, busy || !canRedo)
    setDisabled(this.applyButton, busy || !canApply)
    setDisabled(this.cancelButton, busy)
    this.setHint(hint)
    this.updateConfirm(canConfirm)
    this.updateView(state)
    for (const { tool, button } of this.toolButtons) {
      const status = this.panels[tool.id]?.status?.(state)
      setDisabled(button, busy || (tool.activate !== undefined && !canOpenTool) || Boolean(status?.unavailable))
      if (status) {
        this.markInUse(button, status.inUse, status.unavailable)
      }
    }
    for (const panel of Object.values(this.panels)) {
      panel.update(state)
    }
  }

  /** Updates the zoom buttons of an open tool, which a pan or a zoom changes. */
  updateView({ canZoomIn, canZoomOut }: Pick<EditBarState, 'canZoomIn' | 'canZoomOut'>): void {
    setDisabled(this.zoomInButton, !canZoomIn)
    setDisabled(this.zoomOutButton, !canZoomOut)
  }

  /** Cancels, asking first if there are changes to lose. */
  requestCancel(commands: Pick<EditBarCommands, 'cancel'>): void {
    if (this.busy) {
      return
    }
    if (!this.canApply) {
      commands.cancel()
      return
    }
    this.controls.hidden = true
    this.confirmation.hidden = false
    // The safe choice takes the focus, so pressing Enter again does not lose the work
    this.keepButton.focus()
  }

  /**
   * Moves the keyboard focus to the button of a tool, or to the bar. A tool that a method opened can have its button
   * hidden by `tools`, and a hidden button cannot take the focus, so the bar takes it then.
   */
  focus(toolId?: ToolId): void {
    const button = this.toolButtons.find(({ tool, button: candidate }) => tool.id === toolId && !candidate.hidden)?.button
      ?? this.controls.querySelector<HTMLButtonElement>('button[tabindex="0"]')
    button?.focus()
  }

  /** Moves the keyboard focus into the panel of the open tool. */
  focusPanel(): void {
    this.openPanel?.focus?.()
  }

  private get openPanel(): EditPanel | undefined {
    return this.activeTool
      ? this.panels[this.activeTool.id]
      : undefined
  }

  private nameTool(): void {
    const name = this.activeTool
      ? this.labels[this.activeTool.actions[0]!.id]
      : ''
    this.toolControls.setAttribute('aria-label', name)
    this.title.textContent = name
  }

  /** Allows Done or not. While it waits, the hint describes it to screen readers, so they hear what it waits for. */
  private updateConfirm(canConfirm: boolean): void {
    setDisabled(this.confirmToolButton, !canConfirm)
    if (canConfirm) {
      this.confirmToolButton.removeAttribute('aria-describedby')
    }
    else {
      this.confirmToolButton.setAttribute('aria-describedby', this.hint.id)
    }
  }

  /**
   * Shows the dot of a button whose setting is in effect, and describes it so to screen readers. A `reason` describes
   * it instead, such as why it cannot open.
   */
  private markInUse(button: HTMLButtonElement, inUse: boolean, reason: HTMLElement | null): void {
    const dot = button.querySelector<HTMLElement>('.paperpic-edit-dot')
    if (dot) {
      dot.hidden = !inUse
    }
    const description = reason ?? (inUse ? this.inUse : null)
    if (description) {
      button.setAttribute('aria-describedby', description.id)
    }
    else {
      button.removeAttribute('aria-describedby')
    }
  }

  private closeConfirmation(restoreFocus = true): void {
    const wasOpen = !this.confirmation.hidden
    this.confirmation.hidden = true
    this.controls.hidden = this.activeTool !== null
    if (wasOpen && restoreFocus) {
      this.cancelButton.focus()
    }
  }
}
