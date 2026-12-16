"use client";

import { useState, type ReactNode } from "react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

type Props = { title: string; text: string; action: string; onConfirm: () => void | Promise<void>; children?: ReactNode; open?: boolean; onOpenChange?: (open: boolean) => void };

/** Asks before anything that cannot be undone. */
export function Confirm({ title, text, action, onConfirm, children, open, onOpenChange }: Props) {
  const [own, setOwn] = useState(false);
  return (
    <AlertDialog open={open ?? own} onOpenChange={onOpenChange ?? setOwn}>
      {children && <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>}
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{text}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={() => void onConfirm()}>{action}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
