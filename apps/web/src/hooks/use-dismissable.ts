import { useEffect, type RefObject } from "react";

interface UseDismissableOptions {
  restoreFocusRef?: RefObject<HTMLElement | null>;
}

/**
 * Closes a popover or menu when the user clicks outside its container or
 * presses Escape. Escape returns focus to the control that opened it.
 */
export function useDismissable(
  open: boolean,
  onDismiss: () => void,
  containerRefs: Array<RefObject<HTMLElement | null>>,
  { restoreFocusRef }: UseDismissableOptions = {},
) {
  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (containerRefs.some((ref) => ref.current?.contains(target))) {
        return;
      }
      onDismiss();
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      onDismiss();
      restoreFocusRef?.current?.focus();
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onDismiss, containerRefs, restoreFocusRef]);
}
