"use client";

import { AnimatePresence, motion } from "motion/react";
import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/lib/action-state";
import { btn } from "./ui";

type Action = (prev: ActionState, formData: FormData) => Promise<ActionState>;

/** Formular für eine Server Action. Zeigt Fehler und Erfolg direkt darunter an. */
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess = false,
  showMessage = true,
  errorClassName = "text-danger",
  messageClassName = "text-muted",
}: {
  action: Action;
  children: ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  showMessage?: boolean;
  /** Farben für Fehler und Meldung, etwa auf farbigem Grund */
  errorClassName?: string;
  messageClassName?: string;
}) {
  const [state, formAction] = useActionState(action, {} as ActionState);
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (resetOnSuccess && state.message) ref.current?.reset();
  }, [state, resetOnSuccess]);

  return (
    <form ref={ref} action={formAction} className={className}>
      {children}
      <AnimatePresence initial={false}>
        {state.error && (
          <motion.p
            key={`e-${state.error}`}
            role="alert"
            initial={{ opacity: 0, y: -6, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className={`mt-2 text-base font-bold leading-5 ${errorClassName}`}
          >
            {state.error}
          </motion.p>
        )}
        {showMessage && state.message && (
          <motion.p
            key={`m-${state.message}`}
            role="status"
            initial={{ opacity: 0, y: -6, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className={`mt-2 text-base font-semibold leading-5 ${messageClassName}`}
          >
            {state.message}
          </motion.p>
        )}
      </AnimatePresence>
    </form>
  );
}

export function SubmitButton({
  children,
  className = btn,
  onClick,
  disabled,
  name,
  value,
  label,
}: {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  disabled?: boolean;
  name?: string;
  value?: string;
  /** Zugänglicher Name, wenn der sichtbare Text allein nicht reicht */
  label?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <motion.button
      type="submit"
      name={name}
      value={value}
      className={className}
      disabled={pending || disabled}
      aria-busy={pending}
      aria-label={label}
      onClick={onClick}
      whileTap={disabled || pending ? undefined : { scale: 0.95 }}
      animate={pending ? { opacity: [1, 0.55, 1] } : { opacity: disabled ? 0.35 : 1 }}
      transition={pending ? { duration: 0.9, repeat: Infinity } : { duration: 0.15 }}
    >
      {children}
    </motion.button>
  );
}

/** Button, der erst nach einer Rückfrage das umgebende Formular abschickt. */
export function ConfirmButton({
  label,
  title,
  description,
  confirmLabel,
  className = btn,
  confirmClassName,
  disabled,
}: {
  label: ReactNode;
  title: string;
  description: string;
  confirmLabel: string;
  className?: string;
  confirmClassName: string;
  disabled?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <motion.button
        type="button"
        className={className}
        disabled={disabled}
        onClick={() => ref.current?.showModal()}
        whileTap={disabled ? undefined : { scale: 0.96 }}
        whileHover={disabled ? undefined : { y: -2 }}
      >
        {label}
      </motion.button>
      <dialog
        ref={ref}
        className="m-auto w-[min(92vw,420px)] rounded-[26px] border-0 bg-white p-5 text-ink shadow-pop"
      >
        <h2 className="text-2xl font-extrabold leading-7 tracking-[-0.02em]">{title}</h2>
        <p className="mt-2 text-[17px] leading-6 text-muted">{description}</p>
        <div className="mt-5 flex gap-2">
          <button type="button" className={`${btn} flex-1`} onClick={() => ref.current?.close()}>
            Abbrechen
          </button>
          <SubmitButton className={`${confirmClassName} flex-1`} onClick={() => ref.current?.close()}>
            {confirmLabel}
          </SubmitButton>
        </div>
      </dialog>
    </>
  );
}
