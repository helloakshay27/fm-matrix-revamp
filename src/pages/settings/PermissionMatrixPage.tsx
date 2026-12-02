/**
 * Permission Matrix - one screen for the whole Package -> Sub-package ->
 * Action hierarchy, with the organization's enable/discard overlay and one
 * column per persona.
 *
 * Replaces four disconnected screens: the three flat `lock-*` lists, which
 * each show one level with no sight of the others, and the role page, which
 * shows modules as a tab strip and flattens the two levels below it.
 *
 * Reads the master catalogue from `/lock_modules.json` (nested three levels
 * deep, each level carrying `active`) and persona grants from
 * `lock_roles_with_modules`, which returns only switched-on nodes - so the
 * catalogue drives what renders and grants are looked up against it.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ChevronsDownUp,
  ChevronsUpDown,
  Eye,
  FileSpreadsheet,
  FileText,
  Loader2,
  Mail,
  RotateCcw,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import * as XLSX from "xlsx";
import html2pdf from "html2pdf.js";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useDynamicPermissions } from "@/hooks/useDynamicPermissions";
import { moduleService } from "@/services/moduleService";
import { roleService, type RoleWithModules } from "@/services/roleService";

import {
  PermissionMatrix,
  type MatrixColumn,
} from "@/components/permissions/PermissionMatrixTree";
import {
  PermissionPreviewDialog,
  type PreviewColumn,
} from "@/components/permissions/PermissionPreviewDialog";
import {
  allParentPaths,
  buildTree,
  changedPathSet,
  computeTriStates,
  countEnabledLeaves,
  detectActionCollisions,
  detectSubPackageKeyCollisions,
  diffColumn,
  filterTree,
  flattenLeaves,
  indexByPath,
  seedOrganizationState,
  seedPersonaState,
  setNodeValue,
  toRoleWithModules,
  walk,
  type ActionCollision,
  type ColumnState,
  type FunctionKeyCollision,
  type MatrixNode,
} from "@/components/permissions/permissionMatrix";

const ORG_COLUMN = "__organization";

/** How many persona columns to open with - more fit behind the picker. */
const DEFAULT_VISIBLE_PERSONAS = 4;

const organizationName = () =>
  localStorage.getItem("selectedOrg") ||
  localStorage.getItem("selectedCompany") ||
  "this organization";

export const PermissionMatrixPage = () => {
  const { shouldShow } = useDynamicPermissions();
  const canEdit = shouldShow("Lock Module", "update");

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [tree, setTree] = useState<MatrixNode[]>([]);
  const [roles, setRoles] = useState<RoleWithModules[]>([]);

  const [baseline, setBaseline] = useState<Record<string, ColumnState>>({});
  const [current, setCurrent] = useState<Record<string, ColumnState>>({});

  const [visiblePersonas, setVisiblePersonas] = useState<string[]>([]);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState("");
  const [showDiscarded, setShowDiscarded] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [exporting, setExporting] = useState(false);

  const reportRef = useRef<HTMLDivElement>(null);
  const orgName = organizationName();

  /* ------------------------------------------------------------- loading -- */

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      // `fetchRolesWithModules` falls back to hard-coded sample roles when the
      // endpoint fails, and those carry low ids that collide with real ones -
      // submitting against them would PATCH a real role. The plain roles list
      // rethrows instead of substituting, so it is fetched as well and used to
      // admit only personas that genuinely exist.
      const [modules, rolesWithModules, realRoles] = await Promise.all([
        moduleService.fetchModules(),
        roleService.fetchRolesWithModules(),
        roleService.fetchRoles(),
      ]);

      const realRoleIds = new Set((realRoles || []).map((role) => role.id));
      const nextTree = buildTree(modules);
      const nextRoles = (rolesWithModules || []).filter((role) =>
        realRoleIds.has(role.role_id ?? role.id)
      );

      const states: Record<string, ColumnState> = {
        [ORG_COLUMN]: seedOrganizationState(nextTree),
      };
      nextRoles.forEach((role) => {
        states[`role-${role.role_id ?? role.id}`] = seedPersonaState(
          nextTree,
          role
        );
      });

      setTree(nextTree);
      setRoles(nextRoles);
      setBaseline(states);
      setCurrent(states);
      setVisiblePersonas(
        nextRoles
          .slice(0, DEFAULT_VISIBLE_PERSONAS)
          .map((role) => `role-${role.role_id ?? role.id}`)
      );
      // Packages open, their children closed - the first screen shows the
      // whole product's shape without scrolling past every action.
      setExpanded(new Set(nextTree.map((node) => node.path)));
    } catch (error) {
      console.error("Error loading permission matrix:", error);
      setLoadError(
        error instanceof Error ? error.message : "Could not load the matrix"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  /* ------------------------------------------------------------- columns -- */

  const personaColumns = useMemo(
    () =>
      roles.map((role) => ({
        key: `role-${role.role_id ?? role.id}`,
        label: role.role_name || `Role ${role.role_id ?? role.id}`,
        role,
      })),
    [roles]
  );

  const activeColumnKeys = useMemo(
    () => [ORG_COLUMN, ...visiblePersonas],
    [visiblePersonas]
  );

  // Tri-states and change sets are computed against the FULL tree, so
  // searching never changes what a parent rolls up to.
  const triByColumn = useMemo(() => {
    const result: Record<string, Record<string, boolean | "indeterminate">> =
      {};
    activeColumnKeys.forEach((key) => {
      result[key] = computeTriStates(tree, current[key] || {});
    });
    return result;
  }, [tree, current, activeColumnKeys]);

  const changedByColumn = useMemo(() => {
    const result: Record<string, Set<string>> = {};
    activeColumnKeys.forEach((key) => {
      result[key] = changedPathSet(tree, baseline[key] || {}, current[key] || {});
    });
    return result;
  }, [tree, baseline, current, activeColumnKeys]);

  const columns: MatrixColumn[] = useMemo(() => {
    const organization: MatrixColumn = {
      key: ORG_COLUMN,
      label: "Enabled",
      hint: orgName,
      tri: triByColumn[ORG_COLUMN] || {},
      changed: changedByColumn[ORG_COLUMN] || new Set<string>(),
      isOrganization: true,
      readOnly: !canEdit,
    };

    // Driven off personaColumns, not the selection, so columns keep the order
    // the roles came back in however they were ticked on and off.
    const personas = personaColumns
      .filter((column) => visiblePersonas.includes(column.key))
      .map((column) => ({
        key: column.key,
        label: column.label,
        hint: `${countEnabledLeaves(tree, current[column.key] || {})} granted`,
        tri: triByColumn[column.key] || {},
        changed: changedByColumn[column.key] || new Set<string>(),
        readOnly: !canEdit,
      }));

    return [organization, ...personas];
  }, [
    orgName,
    triByColumn,
    changedByColumn,
    canEdit,
    visiblePersonas,
    personaColumns,
    tree,
    current,
  ]);

  const visibleRoots = useMemo(() => filterTree(tree, query), [tree, query]);

  /* --------------------------------------------------------------- edits -- */

  const nodesByPath = useMemo(() => indexByPath(tree), [tree]);

  const handleToggleNode = useCallback(
    (columnKey: string, node: MatrixNode, value: boolean) => {
      // Always operate on the node from the unfiltered tree, so toggling a
      // parent while a search is active still cascades to hidden children.
      const target = nodesByPath.get(node.path) ?? node;
      setCurrent((previous) => ({
        ...previous,
        [columnKey]: setNodeValue(
          tree,
          previous[columnKey] || {},
          target,
          value
        ),
      }));
    },
    [nodesByPath, tree]
  );

  const handleToggleExpanded = useCallback((path: string, open: boolean) => {
    setExpanded((previous) => {
      const next = new Set(previous);
      if (open) next.add(path);
      else next.delete(path);
      return next;
    });
  }, []);

  const expandAll = () => setExpanded(new Set(allParentPaths(visibleRoots)));
  const collapseAll = () => setExpanded(new Set());

  const discardChanges = () => {
    setCurrent(baseline);
    toast.info("Unsaved changes discarded");
  };

  /* ---------------------------------------------------------------- diff -- */

  const previewColumns: PreviewColumn[] = useMemo(
    () =>
      activeColumnKeys.map((key) => {
        const column = columns.find((candidate) => candidate.key === key);
        return {
          key,
          label: column?.label || key,
          isOrganization: key === ORG_COLUMN,
          changes: diffColumn(tree, baseline[key] || {}, current[key] || {}),
        };
      }),
    [activeColumnKeys, columns, tree, baseline, current]
  );

  /** Changes on personas hidden behind the picker still count and still save. */
  const hiddenChangeCount = useMemo(() => {
    return personaColumns
      .filter((column) => !visiblePersonas.includes(column.key))
      .reduce(
        (total, column) =>
          total +
          diffColumn(tree, baseline[column.key] || {}, current[column.key] || {})
            .length,
        0
      );
  }, [personaColumns, visiblePersonas, tree, baseline, current]);

  const visibleChangeCount = previewColumns.reduce(
    (total, column) => total + column.changes.length,
    0
  );
  const totalChangeCount = visibleChangeCount + hiddenChangeCount;

  const { actionCollisions, keyCollisions } = useMemo(() => {
    const actions = new Map<string, ActionCollision>();
    const keys = new Map<string, FunctionKeyCollision>();

    personaColumns.forEach((column) => {
      const state = current[column.key] || {};
      detectActionCollisions(tree, state).forEach((collision) =>
        actions.set(
          `${collision.packageLabel}|${collision.subPackageLabel}|${collision.actionKey}`,
          collision
        )
      );
      detectSubPackageKeyCollisions(tree, state).forEach((collision) =>
        keys.set(collision.wireKey, collision)
      );
    });

    return {
      actionCollisions: Array.from(actions.values()),
      keyCollisions: Array.from(keys.values()),
    };
  }, [personaColumns, tree, current]);

  /* -------------------------------------------------------------- submit -- */

  const handleSubmit = async () => {
    setSubmitting(true);
    const failures: string[] = [];

    try {
      // 1. Enable / discard - one `active` PATCH per node that actually moved.
      const beforeOrg = computeTriStates(tree, baseline[ORG_COLUMN] || {});
      const afterOrg = computeTriStates(tree, current[ORG_COLUMN] || {});
      const orgWrites: Array<{ node: MatrixNode; active: boolean }> = [];

      walk(tree, (node) => {
        const was = beforeOrg[node.path] !== false;
        const now = afterOrg[node.path] !== false;
        if (was !== now) orgWrites.push({ node, active: now });
      });

      for (const write of orgWrites) {
        try {
          if (write.node.kind === "package") {
            await moduleService.setModuleActive(write.node.id, write.active);
          } else if (write.node.kind === "subPackage") {
            await moduleService.setFunctionActive(write.node.id, write.active);
          } else {
            await moduleService.setSubFunctionActive(
              write.node.id,
              write.active
            );
          }
        } catch (error) {
          console.error("Enable/discard failed for", write.node.path, error);
          failures.push(write.node.label);
        }
      }

      // 2. Persona grants - through the same role endpoint the role screens
      //    use, so the wire format is unchanged.
      for (const column of personaColumns) {
        const changes = diffColumn(
          tree,
          baseline[column.key] || {},
          current[column.key] || {}
        );
        if (changes.length === 0) continue;

        try {
          await roleService.updateRoleWithModules(
            toRoleWithModules(tree, current[column.key] || {}, column.role)
          );
        } catch (error) {
          console.error("Role update failed for", column.label, error);
          failures.push(column.label);
        }
      }

      if (failures.length > 0) {
        toast.error(
          `Applied with ${failures.length} failure${failures.length === 1 ? "" : "s"}`,
          { description: failures.slice(0, 4).join(", ") }
        );
      } else {
        toast.success(
          `Applied ${totalChangeCount} change${totalChangeCount === 1 ? "" : "s"}`
        );
      }

      setPreviewOpen(false);
      await load();
    } catch (error) {
      console.error("Error applying permission changes:", error);
      toast.error(
        error instanceof Error ? error.message : "Could not apply the changes"
      );
    } finally {
      setSubmitting(false);
    }
  };

  /* -------------------------------------------------------------- report -- */

  const reportRows = useMemo(() => {
    const triples: Array<Record<string, string>> = [];
    const label = (value: boolean | "indeterminate" | undefined) =>
      value === true ? "Yes" : value === "indeterminate" ? "Partial" : "No";

    tree.forEach((pkg) => {
      const pkgRow = (
        subPackage: string,
        action: string,
        path: string
      ): Record<string, string> => {
        const row: Record<string, string> = {
          Package: pkg.label,
          "Sub-package": subPackage,
          Action: action,
          "In org": label(triByColumn[ORG_COLUMN]?.[path]),
        };
        visiblePersonas.forEach((key) => {
          const column = personaColumns.find(
            (candidate) => candidate.key === key
          );
          if (column) row[column.label] = label(triByColumn[key]?.[path]);
        });
        return row;
      };

      triples.push(pkgRow("", "", pkg.path));
      pkg.children.forEach((subPkg) => {
        triples.push(pkgRow(subPkg.label, "", subPkg.path));
        subPkg.children.forEach((action) => {
          triples.push(pkgRow(subPkg.label, action.label, action.path));
        });
      });
    });

    return triples;
  }, [tree, triByColumn, visiblePersonas, personaColumns]);

  const exportExcel = () => {
    if (reportRows.length === 0) {
      toast.error("Nothing to export yet");
      return;
    }
    const sheet = XLSX.utils.json_to_sheet(reportRows);
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, sheet, "Permissions");
    XLSX.writeFile(
      book,
      `permission_matrix_${orgName.replace(/\s+/g, "_")}.xlsx`
    );
    toast.success("Excel report downloaded");
  };

  const exportPdf = async () => {
    if (!reportRef.current) return;
    setExporting(true);
    try {
      const html = `
        <html>
          <head>
            <meta charset="utf-8" />
            <style>
              body { font-family: Helvetica, Arial, sans-serif; color: #1a1a18; }
              h1 { font-size: 16px; margin: 0 0 4px; }
              p.meta { font-size: 10px; color: #6b6b62; margin: 0 0 12px; }
              table { width: 100%; border-collapse: collapse; font-size: 9px; }
              th { background: #f6f4ee; text-align: left; padding: 4px 6px; border-bottom: 1px solid #d8d3c6; }
              td { padding: 3px 6px; border-bottom: 1px solid #f0ede4; }
            </style>
          </head>
          <body>
            <h1>Permission matrix &mdash; ${orgName}</h1>
            <p class="meta">Generated ${new Date().toLocaleString()} &middot; ${reportRows.length} rows</p>
            ${reportRef.current.innerHTML}
          </body>
        </html>`;

      await html2pdf()
        .from(html)
        .set({
          margin: 8,
          filename: `permission_matrix_${orgName.replace(/\s+/g, "_")}.pdf`,
          image: { type: "jpeg" as const, quality: 0.98 },
          html2canvas: { scale: 2, logging: false, useCORS: true },
          jsPDF: { unit: "mm", format: "a4", orientation: "landscape" as const },
        })
        .save();

      toast.success("PDF report downloaded");
    } catch (error) {
      console.error("Error exporting PDF:", error);
      toast.error("Could not generate the PDF");
    } finally {
      setExporting(false);
    }
  };

  /* --------------------------------------------------------------- views -- */

  const leafCount = useMemo(() => flattenLeaves(tree).length, [tree]);

  if (loading) {
    return (
      <div className="flex items-center gap-3 p-6 lg:p-8">
        <Loader2 className="h-5 w-5 animate-spin text-[#1a1a18]" />
        <span className="text-[13px] text-[#55554e]">
          Loading the product catalogue and persona grants...
        </span>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="p-6 lg:p-8">
        <div className="flex max-w-xl items-start gap-3 rounded-lg border border-[#a32126]/30 bg-[#a32126]/6 p-4">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#a32126]" />
          <div>
            <p className="text-[13px] font-semibold text-[#1a1a18]">
              Could not load the matrix
            </p>
            <p className="mt-1 text-[12px] text-[#55554e]">{loadError}</p>
            <Button
              onClick={load}
              className="mt-3 h-8 bg-[#1a1a18] text-[12.5px] text-white hover:bg-[#12100e]"
            >
              Try again
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <TooltipProvider delayDuration={200}>
      <div className="space-y-4 p-4 lg:p-6">
        {/* ------------------------------------------------------- heading -- */}
        <header className="space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E5E0D3] text-[#1a1a18]">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-bold tracking-tight text-[#1a1a18] lg:text-2xl">
                    Permission Matrix
                  </h1>
                  <span className="rounded-full border border-[#d8d3c6] bg-[#f1eee5] px-2 py-[2px] text-[10.5px] font-semibold uppercase tracking-wide text-[#6b6b62]">
                    FM
                  </span>
                </div>
                <p className="text-[12.5px] text-[#6b6b62]">
                  Package, sub-package and action in one grid. The product owns
                  the structure; {orgName} differs only by what is enabled.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={exportExcel}
                className="h-9 border-[#d8d3c6] text-[12.5px]"
              >
                <FileSpreadsheet className="mr-2 h-3.5 w-3.5" />
                Excel
              </Button>
              <Button
                variant="outline"
                onClick={exportPdf}
                disabled={exporting}
                className="h-9 border-[#d8d3c6] text-[12.5px]"
              >
                {exporting ? (
                  <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <FileText className="mr-2 h-3.5 w-3.5" />
                )}
                PDF
              </Button>

              {/* The agreed flow ends "report to admin + email to client".
                  The report is done; the send has no endpoint - every mail
                  route in the app is read-only and the one send-mail button in
                  the product is gated on a server flag, so the backend owns
                  this action. Shown disabled rather than omitted, so the
                  missing dependency is visible on the screen that needs it. */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <span>
                    <Button
                      variant="outline"
                      disabled
                      className="h-9 border-[#d8d3c6] text-[12.5px]"
                    >
                      <Mail className="mr-2 h-3.5 w-3.5" />
                      Email to client
                    </Button>
                  </span>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="max-w-[260px] text-[11.5px]">
                    Waiting on a send endpoint. Download the PDF or Excel report
                    and attach it in the meantime.
                  </p>
                </TooltipContent>
              </Tooltip>
            </div>
          </div>
        </header>

        {/* --------------------------------------------------------- toolbar -- */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#a3a399]" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search packages, sub-packages and actions..."
              className="h-9 border-[#d8d3c6] pl-9 text-[13px]"
            />
          </div>

          <Button
            variant="outline"
            onClick={expandAll}
            className="h-9 border-[#d8d3c6] text-[12.5px]"
          >
            <ChevronsUpDown className="mr-2 h-3.5 w-3.5" />
            Expand all
          </Button>
          <Button
            variant="outline"
            onClick={collapseAll}
            className="h-9 border-[#d8d3c6] text-[12.5px]"
          >
            <ChevronsDownUp className="mr-2 h-3.5 w-3.5" />
            Collapse
          </Button>

          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className="h-9 border-[#d8d3c6] text-[12.5px]"
              >
                <Users className="mr-2 h-3.5 w-3.5" />
                Personas ({visiblePersonas.length}/{personaColumns.length})
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-72 bg-white p-0">
              <div className="border-b border-[#ece8dd] px-3 py-2 text-[11.5px] font-medium text-[#6b6b62]">
                Columns to show
              </div>
              <ScrollArea className="max-h-[280px]">
                <div className="space-y-0.5 p-2">
                  {personaColumns.length === 0 && (
                    <p className="px-1 py-2 text-[12px] text-[#8a8a80]">
                      No personas returned for this organization.
                    </p>
                  )}
                  {personaColumns.map((column) => {
                    const checked = visiblePersonas.includes(column.key);
                    const dirty =
                      (changedByColumn[column.key]?.size ?? 0) > 0 ||
                      diffColumn(
                        tree,
                        baseline[column.key] || {},
                        current[column.key] || {}
                      ).length > 0;

                    return (
                      <label
                        key={column.key}
                        className="flex cursor-pointer items-center gap-2 rounded px-1.5 py-1.5 hover:bg-[#faf8f2]"
                      >
                        <Checkbox
                          checked={checked}
                          onCheckedChange={(next) =>
                            setVisiblePersonas((previous) =>
                              next === true
                                ? [...previous, column.key]
                                : previous.filter((key) => key !== column.key)
                            )
                          }
                        />
                        <span className="truncate text-[12.5px] text-[#30302c]">
                          {column.label}
                        </span>
                        {dirty && (
                          <span className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-[#d97757]" />
                        )}
                      </label>
                    );
                  })}
                </div>
              </ScrollArea>
            </PopoverContent>
          </Popover>

          <label className="flex items-center gap-2 rounded-lg border border-[#d8d3c6] px-3 py-[7px]">
            <Switch
              checked={showDiscarded}
              onCheckedChange={setShowDiscarded}
            />
            <span className="whitespace-nowrap text-[12.5px] text-[#55554e]">
              Show discarded
            </span>
          </label>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-4 text-[11.5px] text-[#6b6b62]">
          <span className="flex items-center gap-1.5">
            <Checkbox checked className="pointer-events-none" />
            all children on
          </span>
          <span className="flex items-center gap-1.5">
            <Checkbox checked="indeterminate" className="pointer-events-none" />
            some children on
          </span>
          <span className="flex items-center gap-1.5">
            <Checkbox className="pointer-events-none" />
            discarded
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded ring-2 ring-[#d97757]" />
            changed, not saved
          </span>
          <span className="ml-auto">
            {tree.length} packages &middot; {leafCount} leaf permissions
          </span>
        </div>

        {!canEdit && (
          <div className="flex items-start gap-2 rounded-lg border border-[#2f6fe0]/30 bg-[#2f6fe0]/6 p-3">
            <Eye className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2f6fe0]" />
            <p className="text-[12px] text-[#55554e]">
              Read-only. Applying changes needs update permission on Lock
              Module.
            </p>
          </div>
        )}

        {/* ------------------------------------------------------------ tree -- */}
        <div className="overflow-hidden rounded-lg border border-[#e4e0d6] bg-white">
          <div className="max-h-[calc(100vh-330px)] min-h-[340px] overflow-auto">
            <PermissionMatrix
              roots={visibleRoots}
              columns={columns}
              expanded={expanded}
              onToggleExpanded={handleToggleExpanded}
              onToggleNode={handleToggleNode}
              showDiscarded={showDiscarded}
              emptyState={
                <p className="px-4 py-12 text-center text-[13px] text-[#8a8a80]">
                  {query
                    ? `Nothing matches "${query}".`
                    : "The catalogue is empty for this organization."}
                </p>
              }
            />
          </div>
        </div>

        {/* ------------------------------------------------------ action bar -- */}
        <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#e4e0d6] bg-white/95 px-4 py-3 backdrop-blur">
          <div className="text-[12.5px] text-[#55554e]">
            {totalChangeCount === 0 ? (
              <span>No unsaved changes</span>
            ) : (
              <span>
                <span className="font-semibold text-[#1a1a18]">
                  {totalChangeCount} change
                  {totalChangeCount === 1 ? "" : "s"}
                </span>{" "}
                pending
                {hiddenChangeCount > 0 && (
                  <span className="text-[#8a8a80]">
                    {" "}
                    ({hiddenChangeCount} on hidden personas)
                  </span>
                )}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={discardChanges}
              disabled={totalChangeCount === 0 || !canEdit}
              className="h-9 border-[#d8d3c6] text-[12.5px]"
            >
              <RotateCcw className="mr-2 h-3.5 w-3.5" />
              Discard changes
            </Button>
            <Button
              variant="outline"
              onClick={() => setPreviewOpen(true)}
              disabled={totalChangeCount === 0}
              className="h-9 border-[#1a1a18] text-[12.5px] text-[#1a1a18]"
            >
              <Eye className="mr-2 h-3.5 w-3.5" />
              Preview
            </Button>
            <Button
              onClick={() => setPreviewOpen(true)}
              disabled={totalChangeCount === 0 || !canEdit}
              className="h-9 bg-[#1a1a18] text-[12.5px] text-white hover:bg-[#12100e]"
            >
              Submit
            </Button>
          </div>
        </div>

        <PermissionPreviewDialog
          open={previewOpen}
          onOpenChange={setPreviewOpen}
          organizationName={orgName}
          columns={previewColumns}
          actionCollisions={actionCollisions}
          keyCollisions={keyCollisions}
          submitting={submitting}
          canApply={canEdit}
          onConfirm={handleSubmit}
        />

        {/* Off-screen table that the PDF export renders from. */}
        <div className="pointer-events-none absolute -left-[9999px] top-0" aria-hidden>
          <div ref={reportRef}>
            <table>
              <thead>
                <tr>
                  {Object.keys(reportRows[0] || { Package: "" }).map(
                    (heading) => (
                      <th key={heading}>{heading}</th>
                    )
                  )}
                </tr>
              </thead>
              <tbody>
                {reportRows.map((row, index) => (
                  <tr key={index}>
                    {Object.keys(reportRows[0] || {}).map((heading) => (
                      <td key={heading}>{row[heading]}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
};

export default PermissionMatrixPage;
