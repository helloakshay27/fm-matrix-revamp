/**
 * The matrix grid.
 *
 * Laid out the way the hierarchy is actually read on paper: the package is a
 * sticky rail down the left, its sub-packages sit in the column beside it, and
 * each persona is a column of checkboxes to the right. Actions open inside the
 * sub-package column rather than as a third indent level, so the name area
 * never slides sideways and the checkbox columns stay aligned at every depth.
 */

import React from "react";
import { ChevronRight, EyeOff, Lock } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { isLeaf, type MatrixNode, type TriState } from "./permissionMatrix";

export interface MatrixColumn {
  key: string;
  label: string;
  /** Small second line under the heading - org name, grant counts, and so on. */
  hint?: string;
  /** Every node's tri-state, precomputed in one pass per column. */
  tri: Record<string, TriState>;
  /** Paths whose value differs from the loaded baseline. */
  changed: Set<string>;
  /** The organization enable/discard column governs the rest of the row. */
  isOrganization?: boolean;
  readOnly?: boolean;
}

interface PermissionMatrixProps {
  roots: MatrixNode[];
  columns: MatrixColumn[];
  expanded: Set<string>;
  onToggleExpanded: (path: string, open: boolean) => void;
  onToggleNode: (columnKey: string, node: MatrixNode, value: boolean) => void;
  /** False hides what sits under a package the organization has discarded. */
  showDiscarded: boolean;
  emptyState?: React.ReactNode;
}

/* The rail is a fixed width so the sub-package column can stick to its right
 * edge while the persona columns scroll sideways underneath. */
const RAIL = 212;
const NAME_MIN = 300;
const NAME_MAX = 460;
const VALUE_MIN = 104;
const TIER_ONE = 26;
const HEADER_HEIGHT = 60;

const rowTemplate = (count: number) =>
  `minmax(${NAME_MIN}px, ${NAME_MAX}px) repeat(${count}, minmax(${VALUE_MIN}px, 1fr))`;

const checkedProp = (tri: TriState): boolean | "indeterminate" =>
  tri === "indeterminate" ? "indeterminate" : tri;

/* ------------------------------------------------------------------ rows -- */

interface RowSpec {
  node: MatrixNode;
  label: string;
  caption?: string;
  /** Actions sit one step in from their sub-package. */
  indent: number;
  /** The package's own roll-up row, tinted and pinned to the top of a group. */
  summary?: boolean;
  /** Enabled for the organization, counting ancestors as well as itself. */
  available: boolean;
  expandable: boolean;
  childCount?: number;
  hiddenCount?: number;
}

function buildRows(
  pkg: MatrixNode,
  expanded: Set<string>,
  showDiscarded: boolean,
  orgTri: Record<string, TriState> | undefined
): RowSpec[] {
  const inOrg = (node: MatrixNode) =>
    orgTri ? orgTri[node.path] !== false : true;

  const packageAvailable = inOrg(pkg);
  const groupOpen = expanded.has(pkg.path);
  const childrenVisible = showDiscarded || packageAvailable;

  const rows: RowSpec[] = [
    {
      node: pkg,
      label: "Whole package",
      caption:
        !childrenVisible && pkg.children.length > 0
          ? `${pkg.children.length} sub-package${pkg.children.length === 1 ? "" : "s"} hidden`
          : `${pkg.children.length} sub-package${pkg.children.length === 1 ? "" : "s"}`,
      indent: 0,
      summary: true,
      available: packageAvailable,
      expandable: false,
      hiddenCount: childrenVisible ? 0 : pkg.children.length,
    },
  ];

  if (!groupOpen || !childrenVisible) return rows;

  pkg.children.forEach((sub) => {
    const subAvailable = packageAvailable && inOrg(sub);
    const actionsVisible = showDiscarded || subAvailable;
    const subOpen = expanded.has(sub.path) && actionsVisible;

    rows.push({
      node: sub,
      label: sub.label,
      caption:
        sub.wireName && sub.wireName !== sub.label ? sub.wireName : undefined,
      indent: 0,
      available: subAvailable,
      expandable: !isLeaf(sub),
      childCount: sub.children.length,
      hiddenCount: actionsVisible ? 0 : sub.children.length,
    });

    if (!subOpen) return;

    sub.children.forEach((action) => {
      rows.push({
        node: action,
        label: action.label,
        caption:
          action.wireName && action.wireName !== action.label
            ? action.wireName
            : undefined,
        indent: 1,
        available: subAvailable && inOrg(action),
        expandable: false,
      });
    });
  });

  return rows;
}

/* ----------------------------------------------------------------- cells -- */

const ValueCells = ({
  node,
  columns,
  available,
  onToggleNode,
}: {
  node: MatrixNode;
  columns: MatrixColumn[];
  available: boolean;
  onToggleNode: PermissionMatrixProps["onToggleNode"];
}) => (
  <>
    {columns.map((column) => {
      // A persona cannot hold a grant the organization has discarded.
      const blocked = !column.isOrganization && !available;
      const disabled = column.readOnly || blocked;

      return (
        <div
          key={column.key}
          className={cn(
            "flex items-center justify-center self-stretch border-l border-[#e8e4d9]",
            column.isOrganization && "bg-[#faf8f2]"
          )}
        >
          <span
            className={cn(
              "flex h-6 w-6 items-center justify-center rounded",
              column.changed.has(node.path) &&
                "ring-2 ring-[#d97757] ring-offset-1 ring-offset-white"
            )}
            title={blocked ? "Discarded for this organization" : undefined}
          >
            {blocked && !column.readOnly ? (
              <Lock className="h-3 w-3 text-[#c4c4ba]" />
            ) : (
              <Checkbox
                checked={checkedProp(column.tri[node.path] ?? false)}
                disabled={disabled}
                aria-label={`${column.label}: ${node.label}`}
                onCheckedChange={(next) =>
                  onToggleNode(column.key, node, next === true)
                }
              />
            )}
          </span>
        </div>
      );
    })}
  </>
);

/* ---------------------------------------------------------------- header -- */

const MatrixHeader = ({ columns }: { columns: MatrixColumn[] }) => {
  const template = rowTemplate(columns.length);

  return (
    <div className="sticky top-0 z-20 flex border-b-2 border-[#d8d3c6] bg-[#f1eee5]">
      <div
        className="sticky left-0 z-10 flex shrink-0 items-end border-r border-[#d8d3c6] bg-[#f1eee5] px-2.5 pb-2"
        style={{ width: RAIL, height: HEADER_HEIGHT }}
      >
        <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#6b6b62]">
          Package
        </span>
      </div>

      <div className="min-w-0 flex-1">
        {/* Tier 1 - who the column is. */}
        <div
          className="grid border-b border-[#e8e4d9] pr-3"
          style={{ gridTemplateColumns: template, height: TIER_ONE }}
        >
          <div
            className="sticky z-[5] self-stretch bg-[#f1eee5]"
            style={{ left: RAIL }}
          />
          {columns.map((column) => (
            <div
              key={column.key}
              className={cn(
                "flex items-center justify-center self-stretch border-l border-[#e8e4d9] px-1",
                column.isOrganization && "bg-[#faf8f2]"
              )}
            >
              <span
                className="truncate text-[11.5px] font-semibold text-[#1a1a18]"
                title={column.isOrganization ? column.hint : column.label}
              >
                {column.isOrganization ? column.hint : column.label}
              </span>
            </div>
          ))}
        </div>

        {/* Tier 2 - what ticking the box in it means. */}
        <div
          className="grid pr-3"
          style={{
            gridTemplateColumns: template,
            height: HEADER_HEIGHT - TIER_ONE,
          }}
        >
          <div
            className="sticky z-[5] flex items-end self-stretch bg-[#f1eee5] pb-2 pl-3 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#6b6b62]"
            style={{ left: RAIL }}
          >
            Sub-package &rarr; Action
          </div>
          {columns.map((column) => (
            <div
              key={column.key}
              className={cn(
                "flex items-end justify-center self-stretch border-l border-[#e8e4d9] px-1 pb-2",
                column.isOrganization && "bg-[#faf8f2]"
              )}
            >
              <span
                className="truncate text-[10px] text-[#8a8a80]"
                title={column.isOrganization ? column.label : column.hint}
              >
                {column.isOrganization ? column.label : column.hint}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ----------------------------------------------------------------- group -- */

const PackageGroup = ({
  pkg,
  columns,
  expanded,
  onToggleExpanded,
  onToggleNode,
  showDiscarded,
}: Omit<PermissionMatrixProps, "roots" | "emptyState"> & {
  pkg: MatrixNode;
}) => {
  const orgColumn = columns.find((column) => column.isOrganization);
  const rows = buildRows(pkg, expanded, showDiscarded, orgColumn?.tri);
  const groupOpen = expanded.has(pkg.path);
  const packageAvailable = orgColumn ? orgColumn.tri[pkg.path] !== false : true;
  const template = rowTemplate(columns.length);

  return (
    <div className="flex border-b border-[#e4e0d6] last:border-b-0">
      {/* Package rail - stays put while the matrix scrolls sideways, and
          stays on screen while a long package scrolls past vertically. */}
      <div
        className={cn(
          "sticky left-0 z-10 shrink-0 border-r border-[#d8d3c6]",
          packageAvailable ? "bg-[#f8f6f0]" : "bg-[#f4f2ec]"
        )}
        style={{ width: RAIL }}
      >
        <div
          className="sticky flex items-start gap-1.5 px-2.5 py-2.5"
          style={{ top: HEADER_HEIGHT }}
        >
          <button
            type="button"
            onClick={() => onToggleExpanded(pkg.path, !groupOpen)}
            aria-label={groupOpen ? "Collapse package" : "Expand package"}
            aria-expanded={groupOpen}
            className="mt-[1px] flex h-5 w-5 shrink-0 items-center justify-center rounded text-[#8a8a80] hover:bg-[#e8e4d9] hover:text-[#1a1a18]"
          >
            <ChevronRight
              className={cn(
                "h-3.5 w-3.5 transition-transform",
                groupOpen && "rotate-90"
              )}
            />
          </button>

          <div className="min-w-0">
            <p
              className={cn(
                "truncate text-[13px] font-semibold leading-tight",
                packageAvailable ? "text-[#1a1a18]" : "text-[#9a9a90]"
              )}
              title={pkg.label}
            >
              {pkg.label}
            </p>
            {pkg.wireName && pkg.wireName !== pkg.label && (
              <p
                className="truncate font-mono text-[10px] text-[#a3a399]"
                title={pkg.wireName}
              >
                {pkg.wireName}
              </p>
            )}
            {!packageAvailable && (
              <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#e8e4d9] px-1.5 py-[1px] text-[9.5px] font-medium uppercase tracking-wide text-[#6b6b62]">
                <EyeOff className="h-2.5 w-2.5" />
                Discarded
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Rows */}
      <div className="flex min-w-0 flex-1 flex-col bg-white">
        {rows.map((row, index) => (
          <div
            key={row.node.path}
            className={cn(
              "grid items-center border-b border-[#eeeae0] pr-3",
              index === rows.length - 1 && "border-b-0",
              row.summary ? "bg-[#fbfaf6] py-[7px]" : "py-[5px]",
              !row.available && "opacity-55"
            )}
            style={{ gridTemplateColumns: template }}
          >
            <div
              className={cn(
                "sticky z-[5] flex min-w-0 items-center gap-1.5 self-stretch pr-3",
                row.summary ? "bg-[#fbfaf6]" : "bg-white"
              )}
              style={{ left: RAIL, paddingLeft: 12 + row.indent * 20 }}
            >
              {row.expandable ? (
                <button
                  type="button"
                  onClick={() =>
                    onToggleExpanded(row.node.path, !expanded.has(row.node.path))
                  }
                  aria-label={
                    expanded.has(row.node.path) ? "Hide actions" : "Show actions"
                  }
                  aria-expanded={expanded.has(row.node.path)}
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-[#a3a399] hover:bg-[#f0ede4] hover:text-[#1a1a18]"
                >
                  <ChevronRight
                    className={cn(
                      "h-3.5 w-3.5 transition-transform",
                      expanded.has(row.node.path) && "rotate-90"
                    )}
                  />
                </button>
              ) : (
                <span className="h-5 w-5 shrink-0" />
              )}

              <span
                className={cn(
                  "truncate",
                  row.summary
                    ? "text-[12px] font-semibold uppercase tracking-wide text-[#6b6b62]"
                    : row.indent > 0
                      ? "text-[12.5px] text-[#55554e]"
                      : "text-[13px] font-medium text-[#30302c]"
                )}
                title={row.label}
              >
                {row.label}
              </span>

              {row.caption && (
                <span
                  className={cn(
                    "truncate text-[10.5px] text-[#a3a399]",
                    !row.summary && "font-mono"
                  )}
                  title={row.caption}
                >
                  {row.caption}
                </span>
              )}

              {!row.summary && (row.childCount ?? 0) > 0 && (
                <span className="shrink-0 rounded-full bg-[#f0ede4] px-1.5 text-[10px] font-medium text-[#6b6b62]">
                  {row.childCount}
                </span>
              )}

              {(row.hiddenCount ?? 0) > 0 && !row.summary && (
                <span className="flex shrink-0 items-center gap-1 text-[10.5px] text-[#a3a399]">
                  <EyeOff className="h-3 w-3" />
                  {row.hiddenCount} hidden
                </span>
              )}
            </div>

            <ValueCells
              node={row.node}
              columns={columns}
              available={row.available}
              onToggleNode={onToggleNode}
            />
          </div>
        ))}

        <div
          className="grid flex-1 pr-3"
          style={{ gridTemplateColumns: template }}
          aria-hidden
        >
          <div
            className="sticky z-[5] self-stretch bg-white"
            style={{ left: RAIL }}
          />
          {columns.map((column) => (
            <div
              key={column.key}
              className={cn(
                "self-stretch border-l border-[#e8e4d9]",
                column.isOrganization && "bg-[#faf8f2]"
              )}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

/* ---------------------------------------------------------------- matrix -- */

export const PermissionMatrix = ({
  roots,
  columns,
  expanded,
  onToggleExpanded,
  onToggleNode,
  showDiscarded,
  emptyState,
}: PermissionMatrixProps) => (
  <div
    role="treegrid"
    aria-label="Permission matrix"
    style={{ minWidth: RAIL + NAME_MIN + columns.length * VALUE_MIN }}
  >
    <MatrixHeader columns={columns} />
    {roots.length === 0
      ? emptyState
      : roots.map((pkg) => (
          <PackageGroup
            key={pkg.path}
            pkg={pkg}
            columns={columns}
            expanded={expanded}
            onToggleExpanded={onToggleExpanded}
            onToggleNode={onToggleNode}
            showDiscarded={showDiscarded}
          />
        ))}
  </div>
);
