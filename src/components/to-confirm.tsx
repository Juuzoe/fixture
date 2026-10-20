/** A fact only the owner can confirm, marked in place on the draft legal pages so it reads as open, never as a decided term. */
export function ToConfirm({ children }: { children: React.ReactNode }) {
  return (
    <mark className="box-decoration-clone rounded bg-warn-tint px-1 text-warn">
      <strong>To confirm:</strong> {children}
    </mark>
  );
}
