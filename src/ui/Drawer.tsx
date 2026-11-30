import * as Dialog from '@radix-ui/react-dialog';
import type { ReactNode, RefObject } from 'react';
import type { Focusable } from '../app/shellContext';
import { CloseIcon } from './icons';

export interface DrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  side: 'left' | 'right';
  title: string;
  /**
   * Element that receives focus when the drawer closes. The drawer is
   * controlled (no Radix Trigger), so Radix cannot restore focus by itself.
   */
  returnFocusRef: RefObject<Focusable | null>;
  children: ReactNode;
}

/**
 * Modal side sheet used on narrow screens. Radix handles focus trapping,
 * Escape and scroll locking; focus is returned to `returnFocusRef` on close.
 */
export function Drawer({ open, onOpenChange, side, title, returnFocusRef, children }: DrawerProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="mk-scrim fixed inset-0 z-40 bg-scrim" />
        <Dialog.Content
          data-side={side}
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            returnFocusRef.current?.focus({ preventScroll: true });
          }}
          className={
            'mk-drawer fixed inset-y-0 z-50 flex w-[min(22rem,88vw)] flex-col border-line bg-raised shadow-drawer ' +
            (side === 'left' ? 'left-0 border-r' : 'right-0 border-l')
          }
        >
          <div className="flex h-(--mk-topbar-height) shrink-0 items-center justify-between border-b border-line pr-2 pl-4">
            <Dialog.Title className="text-base font-semibold">{title}</Dialog.Title>
            <Dialog.Close
              className="grid size-9 place-items-center rounded-md text-lg text-ink-muted hover:bg-sunken hover:text-ink"
              aria-label="Paneli kapat"
            >
              <CloseIcon />
            </Dialog.Close>
          </div>
          <div className="relative min-h-0 flex-1 overflow-y-auto">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
