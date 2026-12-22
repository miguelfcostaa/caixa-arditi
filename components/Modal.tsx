"use client";

import { useEffect, useRef, type ReactNode, type RefObject } from "react";

interface ModalProps {
  /** id do título dentro da janela. */
  labelledBy: string;
  /** Chamado depois de a janela fechar, seja por botão, Esc ou clique fora. */
  onClose: () => void;
  /** Permite fechar ao clicar fora da janela. */
  dismissOutside?: boolean;
  /** Impede que se feche, por exemplo enquanto um pedido está a decorrer. */
  locked?: boolean;
  dialogRef?: RefObject<HTMLDialogElement | null>;
  className?: string;
  children: ReactNode;
}

/**
 * Janela modal nativa: o browser prende o foco, bloqueia a página, trata do Esc
 * e devolve o foco ao botão que a abriu. Para isso, feche-a com `dialog.close()`
 * (ou um `<form method="dialog">`) e só a retire do ecrã em `onClose`.
 */
export function Modal({
  labelledBy,
  onClose,
  dismissOutside = false,
  locked = false,
  dialogRef,
  className = "",
  children,
}: ModalProps) {
  const ownRef = useRef<HTMLDialogElement>(null);
  const ref = dialogRef ?? ownRef;
  const pressedOutside = useRef(false);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, [ref]);

  const isOutside = (event: React.PointerEvent<HTMLDialogElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return (
      event.clientX < box.left ||
      event.clientX > box.right ||
      event.clientY < box.top ||
      event.clientY > box.bottom
    );
  };

  // O Safari ainda não conhece `closedby`, por isso o clique fora é tratado aqui.
  const needsFallback = () =>
    dismissOutside && !locked && !("closedBy" in HTMLDialogElement.prototype);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      closedby={locked ? "none" : dismissOutside ? "any" : "closerequest"}
      onCancel={(event) => {
        if (locked) event.preventDefault();
      }}
      onClose={onClose}
      onPointerDown={(event) => {
        pressedOutside.current = isOutside(event);
      }}
      onPointerUp={(event) => {
        if (needsFallback() && pressedOutside.current && isOutside(event)) {
          event.currentTarget.close();
        }
      }}
      className={`modal m-auto ${className}`}
    >
      {children}
    </dialog>
  );
}
