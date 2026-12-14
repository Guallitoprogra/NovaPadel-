"use client";

import { useFormStatus } from "react-dom";

export function FormSubmit({ children, disabled = false }: { children: React.ReactNode; disabled?: boolean }) {
  const { pending } = useFormStatus();
  return <button className="button button-primary" type="submit" disabled={disabled || pending}>
    {pending ? "Un momento…" : children}
  </button>;
}
