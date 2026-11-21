"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import Modal from "@/components/ui/Modal";
import Icon from "@/components/shell/icons";
import { api } from "@/lib/client";
import { useToast } from "@/context/ToastContext";

/** Re-saves a quiz with a different status, keeping everything else as is. */
async function setStatus(quizId, status) {
  const { quiz } = await api(`/api/quizzes/${quizId}`);
  const toIso = (v) => (v ? new Date(v).toISOString() : null);
  await api(`/api/quizzes/${quizId}`, {
    method: "PUT",
    body: {
      title: quiz.title,
      description: quiz.description,
      category: quiz.category,
      questions: quiz.questions,
      status,
      visibility: quiz.visibility,
      assignedGroups: quiz.assignedGroups,
      assignedUsers: quiz.assignedUsers,
      settings: quiz.settings,
      availableFrom: toIso(quiz.availableFrom),
      dueAt: toIso(quiz.dueAt),
    },
  });
}

function MenuItem({ icon, children, onClick, href, tone, download }) {
  const cls = `flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm hover:bg-paper ${tone === "danger" ? "text-pen" : "text-ink"}`;
  if (href) {
    return (
      <a role="menuitem" href={href} className={cls} download={download}>
        <Icon name={icon} className="size-4" />
        {children}
      </a>
    );
  }
  return (
    <button role="menuitem" type="button" onClick={onClick} className={cls}>
      <Icon name={icon} className="size-4" />
      {children}
    </button>
  );
}

/**
 * Header actions on the quiz overview: publish (drafts), and a "More" menu with
 * duplicate, export, archive and delete.
 */
export default function QuizActions({ quizId, status, attempts, noun }) {
  const router = useRouter();
  const toast = useToast();
  const [menu, setMenu] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(null);
  const ref = useRef(null);

  useEffect(() => {
    if (!menu) return;
    const onDown = (e) => ref.current && !ref.current.contains(e.target) && setMenu(false);
    const onKey = (e) => e.key === "Escape" && setMenu(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  const run = async (key, fn, message) => {
    setMenu(false);
    setBusy(key);
    try {
      await fn();
      if (message) toast.success(message);
      router.refresh();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(null);
    }
  };

  const duplicate = () =>
    run("duplicate", async () => {
      const { quiz } = await api(`/api/quizzes/${quizId}/duplicate`, { method: "POST" });
      toast.success("Copy created as a draft");
      router.push(`/assessments/${quiz.id}/edit`);
    });

  const remove = async () => {
    setBusy("delete");
    try {
      await api(`/api/quizzes/${quizId}`, { method: "DELETE" });
      toast.success(`Deleted the ${noun}`);
      router.push("/assessments");
      router.refresh();
    } catch (e) {
      toast.error(e.message);
      setBusy(null);
    }
  };

  return (
    <>
      {status === "draft" && (
        <Button onClick={() => run("publish", () => setStatus(quizId, "published"), "Published")} loading={busy === "publish"}>
          Publish
        </Button>
      )}
      {status === "archived" && (
        <Button onClick={() => run("restore", () => setStatus(quizId, "published"), "Restored and live again")} loading={busy === "restore"}>
          Restore
        </Button>
      )}

      <div ref={ref} className="relative">
        <Button variant="secondary" onClick={() => setMenu((m) => !m)} aria-haspopup="menu" aria-expanded={menu} loading={busy === "duplicate" || busy === "archive"}>
          More
          <Icon name="chevron" className="size-4" />
        </Button>
        {menu && (
          <div role="menu" className="absolute right-0 top-full z-30 mt-1.5 w-56 overflow-hidden rounded-md border border-line bg-card py-1 shadow-[var(--shadow-lift)]">
            <MenuItem icon="copy" onClick={duplicate}>
              Duplicate
            </MenuItem>
            <MenuItem icon="download" href={`/api/quizzes/${quizId}/export`} download>
              Export results (CSV)
            </MenuItem>
            {status !== "archived" && (
              <MenuItem icon="tests" onClick={() => run("archive", () => setStatus(quizId, "archived"), "Archived. Nobody can start it now.")}>
                Archive
              </MenuItem>
            )}
            <div className="my-1 border-t border-line" />
            <MenuItem
              icon="trash"
              tone="danger"
              onClick={() => {
                setMenu(false);
                setConfirmDelete(true);
              }}
            >
              Delete
            </MenuItem>
          </div>
        )}
      </div>

      <Modal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        size="sm"
        title={`Delete this ${noun}?`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmDelete(false)} disabled={busy === "delete"}>
              Keep it
            </Button>
            <Button variant="danger" onClick={remove} loading={busy === "delete"}>
              Delete
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-2">
          {attempts > 0
            ? `This also deletes ${attempts} submitted ${attempts === 1 ? "attempt" : "attempts"} and their scores. Archive it instead if you want to keep the results.`
            : "This can't be undone."}
        </p>
      </Modal>
    </>
  );
}
