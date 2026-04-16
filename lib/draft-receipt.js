let currentDraft = null;

export function setDraftReceipt(draft) {
  currentDraft = draft;
}

export function getDraftReceipt() {
  return currentDraft;
}

export function clearDraftReceipt() {
  currentDraft = null;
}
