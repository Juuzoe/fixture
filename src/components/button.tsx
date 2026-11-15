"use client";

import Link from "next/link";
import { useId, type ButtonHTMLAttributes, type MouseEvent, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { cn } from "@/lib/cn";
import { IconLoader2 } from "./icons";

type Variant = "primary" | "secondary" | "outline" | "inverse" | "accent" | "ghost" | "danger";
type Size = "sm" | "md";

const BASE =
  "relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-full font-bold transition-[background-color,color,border-color,transform,opacity] dur-fast ease-out active:scale-[0.97] no-underline hover:no-underline";

/** Pills throughout. Primary is ink with a marigold label; the marigold fill is kept for the one hero moment. */
const VARIANTS: Record<Variant, string> = {
  primary: "bg-night text-night-fg hover:bg-night-hover",
  secondary: "bg-surface-3 text-text hover:bg-border",
  outline: "border border-border-strong bg-surface text-text hover:border-text",
  /** The outline button for the ink band. */
  inverse: "border border-on-night-2 text-on-night hover:border-on-night",
  accent: "bg-accent text-accent-fg hover:bg-accent-hover",
  ghost: "text-link hover:bg-surface-2",
  danger: "bg-danger text-danger-fg hover:bg-danger/90",
};

/** The small size is 44px tall on a phone, where it is pressed with a thumb, and 36px from tablet width. */
const SIZES: Record<Size, string> = {
  md: "control-h px-6 text-base",
  sm: "h-11 px-4 text-xs md:h-9",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", extra?: string): string {
  return cn(BASE, VARIANTS[variant], SIZES[size], extra);
}

type BaseButton = {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
  iconPosition?: "start" | "end";
};

/** A disabled button must say why. The type makes a silent disabled state impossible to write. */
export type ButtonProps = BaseButton &
  ({ disabled?: false; disabledReason?: never } | { disabled: true; disabledReason: string }) &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "disabled">;

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  icon,
  iconPosition = "start",
  disabled,
  disabledReason,
  type = "button",
  className,
  children,
  onClick,
  ...rest
}: ButtonProps) {
  const reasonId = useId();
  const blocked = Boolean(disabled) || loading;
  function handleClick(e: MouseEvent<HTMLButtonElement>) {
    if (blocked) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    onClick?.(e);
  }
  return (
    <>
      <button
        type={type}
        aria-disabled={blocked || undefined}
        aria-busy={loading || undefined}
        aria-describedby={disabled ? reasonId : rest["aria-describedby"]}
        className={cn(buttonClass(variant, size, className), disabled && "cursor-not-allowed opacity-60")}
        onClick={handleClick}
        {...rest}
      >
        <span className={cn("inline-flex items-center gap-2", loading && "opacity-0")}>
          {icon && iconPosition === "start" ? icon : null}
          {children}
          {icon && iconPosition === "end" ? icon : null}
        </span>
        {loading ? (
          <span className="absolute inset-0 flex items-center justify-center" aria-hidden>
            <IconLoader2 size={18} className="turning" />
          </span>
        ) : null}
      </button>
      {disabled ? (
        <span id={reasonId} className="sr-only">
          {disabledReason}
        </span>
      ) : null}
    </>
  );
}

/**
 * The submit button of a form whose action is a plain server action, with no useActionState around it: it shows the
 * wait and takes one press, as the other forms' buttons do. Must be rendered inside the form.
 */
export function SubmitButton(props: ButtonProps) {
  const { pending } = useFormStatus();
  return <Button {...props} type="submit" loading={pending || props.loading} />;
}

/** Navigation is an anchor, even when it looks like a button. Middle-click and open-in-new-tab keep working. */
export function LinkButton({
  href,
  variant = "primary",
  size = "md",
  className,
  children,
  icon,
  iconPosition = "start",
  prefetch,
  "aria-label": ariaLabel,
}: {
  href: string;
  variant?: Variant;
  size?: Size;
  className?: string;
  children: ReactNode;
  icon?: ReactNode;
  iconPosition?: "start" | "end";
  prefetch?: boolean;
  /** For a link whose words repeat down a table ("Open", "Vet"): its words first, then whose row it is. */
  "aria-label"?: string;
}) {
  return (
    <Link href={href} prefetch={prefetch} aria-label={ariaLabel} className={buttonClass(variant, size, className)}>
      {icon && iconPosition === "start" ? icon : null}
      {children}
      {icon && iconPosition === "end" ? icon : null}
    </Link>
  );
}
