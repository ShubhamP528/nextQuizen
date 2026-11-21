"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import Icon from "@/components/shell/icons";
import { useToast } from "@/context/ToastContext";

/** Copies the quiz's take link. */
export default function ShareButton({ quizId, variant = "secondary", size = "md" }) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    const url = `${window.location.origin}/take/${quizId}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Link copied");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link:", url);
    }
  };

  return (
    <Button variant={variant} size={size} onClick={copy}>
      <Icon name={copied ? "check" : "link"} className="size-4" />
      {copied ? "Copied" : "Copy link"}
    </Button>
  );
}
