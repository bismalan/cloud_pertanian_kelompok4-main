import { reactive } from 'vue'

// One app-wide confirm dialog (rendered by ConfirmDialog in App.vue).
// Usage: if (!(await confirmDialog({ title, message }))) return
export const confirmState = reactive({ open: false, title: '', message: '', confirmText: 'Hapus', resolve: null })

export function confirmDialog({ title, message, confirmText = 'Hapus' }) {
  confirmState.resolve?.(false) // a second request cancels the first
  return new Promise((resolve) => Object.assign(confirmState, { open: true, title, message, confirmText, resolve }))
}

export function settleConfirm(ok) {
  const resolve = confirmState.resolve
  confirmState.open = false
  confirmState.resolve = null
  resolve?.(ok)
}
