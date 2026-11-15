import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import { IconChevronDown } from "./icons";

export type FieldAria = { id: string; "aria-describedby"?: string; "aria-invalid"?: boolean };

type FieldProps = {
  label: string;
  hint?: ReactNode;
  error?: string;
  optional?: boolean;
  className?: string;
  children: (aria: FieldAria) => ReactNode;
};

/** The wrapper where the states live. It wires the id, the hint and the error so a caller cannot forget them. */
export function Field({ label, hint, error, optional, className, children }: FieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <label htmlFor={id} className="font-bold">
        {label}
        {optional ? <span className="font-normal text-muted"> (optional)</span> : null}
      </label>
      {hint ? (
        <p id={hintId} className="text-xs text-muted">
          {hint}
        </p>
      ) : null}
      {children({ id, "aria-describedby": describedBy, "aria-invalid": error ? true : undefined })}
      {error ? (
        <p id={errorId} role="alert" className="text-xs font-bold text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export const inputClass =
  "control-h w-full rounded border border-border-control bg-surface px-3 text-text transition-[border-color,box-shadow] dur-fast ease-out hover:border-text-2 aria-invalid:border-danger disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-muted";

export function Input({ className, type, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  const emailHints = type === "email" ? { spellCheck: false, autoCapitalize: "none", autoCorrect: "off" } : {};
  return <input type={type} className={cn(inputClass, className)} {...emailHints} {...rest} />;
}

export function Textarea({ className, rows = 4, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={rows} className={cn(inputClass, "h-auto py-3 leading-body", className)} {...rest} />;
}

/** Native select: free keyboard, free mobile picker, free accessibility. Right for 6 to 12 options. */
export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className={cn("relative block", className)}>
      <select className={cn(inputClass, "appearance-none pr-10")} {...rest}>
        {children}
      </select>
      <IconChevronDown size={18} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
    </span>
  );
}

/** A visible choice: radio or checkbox drawn as a tile. The right control for 2 to 5 mutually exclusive options, and for pick-many grids. */
export function ChoiceTile({
  type,
  name,
  value,
  label,
  detail,
  defaultChecked,
  checked,
  onChange,
  disabled,
  className,
}: {
  type: "radio" | "checkbox";
  name: string;
  value: string;
  label: ReactNode;
  detail?: ReactNode;
  defaultChecked?: boolean;
  checked?: boolean;
  onChange?: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <label
      className={cn(
        "group relative flex min-h-11 cursor-pointer flex-col justify-center rounded border border-border-control bg-surface px-3 py-2 transition-[border-color,background-color] dur-fast ease-out",
        "hover:bg-surface-2 has-checked:border-text has-checked:border-2 has-checked:bg-accent-tint has-focus-visible:outline-2 has-focus-visible:outline-focus has-focus-visible:outline-offset-2",
        disabled && "cursor-not-allowed opacity-60",
        className,
      )}
    >
      <input
        type={type}
        name={name}
        value={value}
        defaultChecked={defaultChecked}
        checked={checked}
        onChange={onChange ? (e) => onChange(e.target.checked) : undefined}
        disabled={disabled}
        className="sr-only"
      />
      <span className="font-bold leading-tight">{label}</span>
      {detail ? <span className="text-xs text-muted">{detail}</span> : null}
    </label>
  );
}

export function Legend({ children, hint }: { children: ReactNode; hint?: string }) {
  return (
    // A legend names its group only as the fieldset's own first child, so nothing wraps it.
    <>
      <legend className="font-bold">{children}</legend>
      {hint ? <p className="text-xs text-muted">{hint}</p> : null}
    </>
  );
}
