"use client";

import { useState } from "react";
import { Button } from "@/components/button";
import { Dialog } from "@/components/dialog";
import { IconArrowRight } from "@/components/icons";

export function StatesClient() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex flex-col gap-4">
      {(["primary", "secondary", "ghost", "danger"] as const).map((v) => (
        <div key={v} className="flex flex-wrap items-center gap-3">
          <span className="w-20 text-xs text-muted">{v}</span>
          <Button variant={v}>Default</Button>
          <Button variant={v} size="sm">
            Small
          </Button>
          <Button variant={v} icon={<IconArrowRight size={18} />} iconPosition="end">
            With icon
          </Button>
          <Button variant={v} loading>
            Loading keeps width
          </Button>
          <Button variant={v} disabled disabledReason="Set your districts and availability first">
            Disabled with reason
          </Button>
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="secondary"
          loading={busy}
          onClick={() => {
            setBusy(true);
            setTimeout(() => setBusy(false), 1500);
          }}
        >
          Click to load for 1.5s
        </Button>
        <Button variant="secondary" onClick={() => setOpen(true)}>
          Open dialog
        </Button>
      </div>
      <Dialog open={open} onClose={() => setOpen(false)} title="End this introduction?">
        <p className="text-text-2">Ends the Tuesday slot with Agnieszka from next week. She keeps the clients she has already won.</p>
        <div className="flex gap-3">
          <Button variant="danger" onClick={() => setOpen(false)}>
            End introduction
          </Button>
          <Button variant="secondary" onClick={() => setOpen(false)} autoFocus>
            Keep it
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
