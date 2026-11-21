"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, Card, CardHeader } from "@/components/ui";
import Modal from "@/components/ui/Modal";
import Icon from "@/components/shell/icons";
import { api } from "@/lib/client";
import { useToast } from "@/context/ToastContext";

export default function JoinCodeCard({ joinCode, terms }) {
  const router = useRouter();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!joinCode) return null;

  const copy = async (text, what) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${what} copied`);
    } catch {
      toast.error("Couldn't copy. Select the text and copy it manually.");
    }
  };

  const regenerate = async () => {
    setBusy(true);
    try {
      await api("/api/orgs/current/join-code", { method: "POST" });
      toast.success("New join code created. The old one no longer works.");
      setConfirm(false);
      router.refresh();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader
        title="Join code"
        description={`${terms.members} enter this code after signing up to join as ${terms.member.toLowerCase()}s.`}
        action={!joinCode.enabled && <Badge tone="warn">Turned off</Badge>}
      />
      <p className="font-display text-[34px] font-bold tracking-[0.18em] tabular select-all" aria-label={`Join code ${joinCode.code.split("").join(" ")}`}>
        {joinCode.code}
      </p>
      {!joinCode.enabled && <p className="mt-1 text-sm text-warn">Joining with a code is turned off in Settings.</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" onClick={() => copy(joinCode.code, "Code")}>
          <Icon name="copy" className="size-4" /> Copy code
        </Button>
        <Button size="sm" variant="secondary" onClick={() => copy(`${window.location.origin}/join/${joinCode.code}`, "Join link")}>
          <Icon name="link" className="size-4" /> Copy join link
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setConfirm(true)}>
          Make a new code
        </Button>
      </div>

      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Make a new join code?"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(false)}>
              Cancel
            </Button>
            <Button loading={busy} onClick={regenerate}>
              Make new code
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-2">
          The current code and join link stop working. People who already joined keep their access.
        </p>
      </Modal>
    </Card>
  );
}
