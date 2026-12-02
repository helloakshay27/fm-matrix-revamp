import React, { useMemo } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Loader2,
  Minus,
  Plus,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import type {
  ActionCollision,
  FunctionKeyCollision,
  LeafChange,
} from "./permissionMatrix";

export interface PreviewColumn {
  key: string;
  label: string;
  isOrganization?: boolean;
  changes: LeafChange[];
}

interface PermissionPreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  organizationName: string;
  columns: PreviewColumn[];
  actionCollisions: ActionCollision[];
  keyCollisions: FunctionKeyCollision[];
  submitting: boolean;
  /** False for a viewer without update permission - the diff still shows. */
  canApply: boolean;
  onConfirm: () => void;
}

/** Groups a column's leaf changes under "Package / Sub-package". */
function groupChanges(changes: LeafChange[]) {
  const groups = new Map<string, LeafChange[]>();
  changes.forEach((change) => {
    const heading = change.groupLabels.join(" / ") || "Top level";
    groups.set(heading, [...(groups.get(heading) || []), change]);
  });
  return Array.from(groups.entries());
}

const ChangePill = ({ to }: { to: boolean }) =>
  to ? (
    <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#12a150]/12 text-[#12a150]">
      <Plus className="h-2.5 w-2.5" />
    </span>
  ) : (
    <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#a32126]/12 text-[#a32126]">
      <Minus className="h-2.5 w-2.5" />
    </span>
  );

export const PermissionPreviewDialog = ({
  open,
  onOpenChange,
  organizationName,
  columns,
  actionCollisions,
  keyCollisions,
  submitting,
  canApply,
  onConfirm,
}: PermissionPreviewDialogProps) => {
  const stats = useMemo(() => {
    const all = columns.flatMap((column) => column.changes);
    return {
      total: all.length,
      granted: all.filter((change) => change.to).length,
      removed: all.filter((change) => !change.to).length,
      touchedColumns: columns.filter((column) => column.changes.length > 0)
        .length,
    };
  }, [columns]);

  const hasWarnings = actionCollisions.length > 0 || keyCollisions.length > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[88vh] w-full max-w-[760px] flex-col gap-0 bg-white p-0">
        <DialogHeader className="border-b border-[#ece8dd] px-6 py-4">
          <DialogTitle className="text-[15px] font-semibold text-[#1a1a18]">
            Preview changes
          </DialogTitle>
          <DialogDescription className="text-[12.5px] text-[#6b6b62]">
            Before and after for {organizationName}. Nothing has been saved
            yet.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-4 gap-3 border-b border-[#ece8dd] bg-[#faf8f2] px-6 py-3">
          {[
            { label: "Changes", value: stats.total },
            { label: "Granted", value: stats.granted },
            { label: "Removed", value: stats.removed },
            { label: "Columns affected", value: stats.touchedColumns },
          ].map((stat) => (
            <div key={stat.label}>
              <div className="text-[18px] font-semibold leading-tight text-[#1a1a18]">
                {stat.value}
              </div>
              <div className="text-[10.5px] uppercase tracking-wide text-[#8a8a80]">
                {stat.label}
              </div>
            </div>
          ))}
        </div>

        <ScrollArea className="min-h-0 flex-1">
          <div className="space-y-5 px-6 py-4">
            {hasWarnings && (
              <div className="rounded-lg border border-[#f2a312]/40 bg-[#f2a312]/8 p-3">
                <div className="flex items-center gap-2 text-[12.5px] font-semibold text-[#8a5a00]">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  This change set cannot be saved without loss
                </div>
                <p className="mt-1 text-[11.5px] leading-relaxed text-[#6b6b62]">
                  The current save format keys permissions on the sub-package
                  name and collapses every action into one of five CRUD keys, so
                  the pairs below share a single slot on the server. Applying
                  this will keep only one of each.
                </p>

                {actionCollisions.length > 0 && (
                  <ul className="mt-2 space-y-1">
                    {actionCollisions.map((collision, index) => (
                      <li
                        key={`${collision.subPackageLabel}-${collision.actionKey}-${index}`}
                        className="text-[11.5px] text-[#55554e]"
                      >
                        <span className="font-medium">
                          {collision.packageLabel} / {collision.subPackageLabel}
                        </span>
                        {": "}
                        {collision.actions.join(" + ")}
                        <ArrowRight className="mx-1 inline h-3 w-3 align-[-1px]" />
                        <span className="font-mono text-[11px]">
                          {collision.actionKey}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}

                {keyCollisions.length > 0 && (
                  <ul className="mt-2 space-y-1">
                    {keyCollisions.map((collision) => (
                      <li
                        key={collision.wireKey}
                        className="text-[11.5px] text-[#55554e]"
                      >
                        <span className="font-mono text-[11px]">
                          {collision.wireKey}
                        </span>{" "}
                        is claimed by {collision.owners.join(" and ")}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {stats.total === 0 && (
              <div className="flex flex-col items-center gap-2 py-10 text-center">
                <Check className="h-5 w-5 text-[#12a150]" />
                <p className="text-[13px] font-medium text-[#1a1a18]">
                  Nothing to apply
                </p>
                <p className="text-[12px] text-[#6b6b62]">
                  The matrix matches what is saved for {organizationName}.
                </p>
              </div>
            )}

            {columns
              .filter((column) => column.changes.length > 0)
              .map((column) => (
                <section key={column.key}>
                  <header className="mb-2 flex items-center gap-2">
                    <h3 className="text-[13px] font-semibold text-[#1a1a18]">
                      {column.label}
                    </h3>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10.5px] font-medium",
                        column.isOrganization
                          ? "bg-[#1a1a18] text-white"
                          : "bg-[#ece8dd] text-[#55554e]"
                      )}
                    >
                      {column.isOrganization
                        ? "Enable / discard"
                        : "Persona grant"}
                    </span>
                    <span className="text-[11.5px] text-[#8a8a80]">
                      {column.changes.filter((change) => change.to).length} on,{" "}
                      {column.changes.filter((change) => !change.to).length} off
                    </span>
                  </header>

                  <div className="overflow-hidden rounded-lg border border-[#ece8dd]">
                    {groupChanges(column.changes).map(
                      ([heading, changes], groupIndex) => (
                        <div
                          key={heading}
                          className={cn(
                            groupIndex > 0 && "border-t border-[#f0ede4]"
                          )}
                        >
                          <div className="bg-[#faf8f2] px-3 py-1.5 text-[11px] font-medium text-[#6b6b62]">
                            {heading}
                          </div>
                          <ul>
                            {changes.map((change) => (
                              <li
                                key={change.path}
                                className="flex items-center gap-2 px-3 py-1.5 text-[12px] text-[#30302c]"
                              >
                                <ChangePill to={change.to} />
                                <span className="truncate">{change.label}</span>
                                <span className="ml-auto shrink-0 font-mono text-[10.5px] text-[#a3a399]">
                                  {change.from ? "on" : "off"}
                                  <ArrowRight className="mx-1 inline h-3 w-3 align-[-1px]" />
                                  {change.to ? "on" : "off"}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )
                    )}
                  </div>
                </section>
              ))}
          </div>
        </ScrollArea>

        <footer className="flex items-center justify-between gap-3 border-t border-[#ece8dd] px-6 py-3">
          <p className="text-[11px] text-[#8a8a80]">
            {canApply
              ? "Persona grants are written through the role endpoint; enable and discard writes the catalogue's active flags."
              : "Read-only: applying changes needs update permission on Lock Module."}
          </p>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
              className="h-9 border-[#d8d3c6] text-[13px]"
            >
              Keep editing
            </Button>
            <Button
              onClick={onConfirm}
              disabled={submitting || stats.total === 0 || !canApply}
              className="h-9 bg-[#1a1a18] text-[13px] text-white hover:bg-[#12100e]"
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                  Applying
                </>
              ) : (
                `Apply ${stats.total} change${stats.total === 1 ? "" : "s"}`
              )}
            </Button>
          </div>
        </footer>
      </DialogContent>
    </Dialog>
  );
};
