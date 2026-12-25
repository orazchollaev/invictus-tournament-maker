import { reactive } from "vue"

interface DialogState {
  visible: boolean
  type: "alert" | "confirm"
  message: string
  confirmLabel: string
  /** Replaces the default Cancel label when set. */
  cancelLabel: string
  /** A small line under the message, such as where to change something later. */
  note: string
  dangerous: boolean
  /** What closing without a button (backdrop, Escape) answers. */
  dismissValue: boolean
  resolve: ((value: boolean) => void) | null
}

export const dialogState = reactive<DialogState>({
  visible: false,
  type: "alert",
  message: "",
  confirmLabel: "Confirm",
  cancelLabel: "",
  note: "",
  dangerous: false,
  dismissValue: false,
  resolve: null,
})

export function resolveDialog(value: boolean) {
  dialogState.visible = false
  dialogState.resolve?.(value)
  dialogState.resolve = null
}

export function showAlert(message: string): Promise<void> {
  return new Promise((resolve) => {
    dialogState.type = "alert"
    dialogState.message = message
    dialogState.dangerous = false
    dialogState.cancelLabel = ""
    dialogState.note = ""
    dialogState.dismissValue = false
    dialogState.confirmLabel = "OK"
    dialogState.resolve = () => resolve()
    dialogState.visible = true
  })
}

export interface ConfirmOptions {
  confirmLabel?: string
  cancelLabel?: string
  note?: string
  dangerous?: boolean
  dismissValue?: boolean
}

export function showConfirm(message: string, opts: ConfirmOptions = {}): Promise<boolean> {
  return new Promise((resolve) => {
    dialogState.type = "confirm"
    dialogState.message = message
    dialogState.dangerous = opts.dangerous ?? false
    dialogState.cancelLabel = opts.cancelLabel ?? ""
    dialogState.note = opts.note ?? ""
    dialogState.dismissValue = opts.dismissValue ?? false
    dialogState.confirmLabel = opts.confirmLabel ?? "Confirm"
    dialogState.resolve = resolve
    dialogState.visible = true
  })
}
