/**
 * Pure logic for the Package -> Sub-package -> Action permission matrix.
 *
 * Deliberately free of React so it can be unit tested and reused by both the
 * matrix screen and the older role pages.
 *
 * Two things this fixes relative to the existing role screens:
 *
 *  1. Parent state is derived from leaves only. The roles API reports
 *     `module_active` / `function_active` (a product-wide master flag) on the
 *     same `enabled` field it uses for a role's own grant, so reading parents
 *     straight off the response conflates "available in the product" with
 *     "granted to this persona". Here parents are always a roll-up of their
 *     children, which keeps the two axes apart.
 *
 *  2. The roles API returns a SPARSE tree - only nodes that are switched on.
 *     Everything renders from the master catalogue (`/lock_modules.json`,
 *     which nests functions and sub functions) and grants are looked up
 *     against it, so discarded rows stay visible instead of vanishing.
 */

import type { LockModule as MasterModule } from "@/services/moduleService";
import type { RoleWithModules } from "@/services/roleService";

export type TriState = boolean | "indeterminate";

export type NodeKind = "package" | "subPackage" | "action";

export interface MatrixNode {
  /** Stable, hierarchical key - also the expansion key. e.g. "m-4.f-19.s-77" */
  path: string;
  kind: NodeKind;
  id: number;
  /** Shown in the tree. */
  label: string;
  /** Secondary line - the machine name the wire payload is keyed on. */
  wireName: string;
  /** `active` exactly as the catalogue returned it, before any edit. */
  catalogueActive: boolean;
  children: MatrixNode[];
}

/** One column's selection: every node path -> on/off. */
export type ColumnState = Record<string, boolean>;

export const PACKAGE_LABEL = "Package";
export const SUB_PACKAGE_LABEL = "Sub-package";
export const ACTION_LABEL = "Action";

export const KIND_LABEL: Record<NodeKind, string> = {
  package: PACKAGE_LABEL,
  subPackage: SUB_PACKAGE_LABEL,
  action: ACTION_LABEL,
};

/* ------------------------------------------------------------------ tree -- */

const slug = (value: string) => value.toLowerCase().trim().replace(/\s+/g, "_");

/**
 * Builds the three level tree from the master catalogue response.
 * `/lock_modules.json` nests `lock_functions` -> `lock_sub_functions`, each
 * carrying its own `active` flag, so one request is enough.
 */
export function buildTree(modules: MasterModule[]): MatrixNode[] {
  return (modules || [])
    .filter((module) => module && module.id != null)
    .map((module) => {
      const modulePath = `m-${module.id}`;
      const functions = module.lock_functions || [];

      return {
        path: modulePath,
        kind: "package" as NodeKind,
        id: Number(module.id),
        label: module.show_name || module.name || `Package ${module.id}`,
        wireName: module.name || "",
        catalogueActive: Boolean(module.active),
        children: functions
          .filter((fn) => fn && fn.id != null)
          .map((fn) => {
            const functionPath = `${modulePath}.f-${fn.id}`;
            const subFunctions = fn.lock_sub_functions || [];

            return {
              path: functionPath,
              kind: "subPackage" as NodeKind,
              id: Number(fn.id),
              label: fn.name || fn.action_name || `Sub-package ${fn.id}`,
              wireName: fn.action_name || slug(fn.name || ""),
              catalogueActive: Boolean(fn.active),
              children: subFunctions
                .filter((sub) => sub && sub.id != null)
                .map((sub) => ({
                  path: `${functionPath}.s-${sub.id}`,
                  kind: "action" as NodeKind,
                  id: Number(sub.id),
                  label:
                    sub.sub_function_name || sub.name || `Action ${sub.id}`,
                  wireName: sub.sub_function_name || sub.name || "",
                  catalogueActive: Boolean(sub.active),
                  children: [],
                })),
            };
          }),
      };
    });
}

export function isLeaf(node: MatrixNode): boolean {
  return node.children.length === 0;
}

export function walk(
  roots: MatrixNode[],
  visit: (node: MatrixNode, ancestors: MatrixNode[]) => void,
  ancestors: MatrixNode[] = []
): void {
  roots.forEach((node) => {
    visit(node, ancestors);
    walk(node.children, visit, [...ancestors, node]);
  });
}

export function flattenLeaves(roots: MatrixNode[]): MatrixNode[] {
  const leaves: MatrixNode[] = [];
  walk(roots, (node) => {
    if (isLeaf(node)) leaves.push(node);
  });
  return leaves;
}

export function indexByPath(roots: MatrixNode[]): Map<string, MatrixNode> {
  const map = new Map<string, MatrixNode>();
  walk(roots, (node) => map.set(node.path, node));
  return map;
}

/** Package / sub-package labels for a leaf, for grouping in the diff. */
export function ancestorLabels(roots: MatrixNode[]): Map<string, string[]> {
  const map = new Map<string, string[]>();
  walk(roots, (node, ancestors) =>
    map.set(
      node.path,
      ancestors.map((a) => a.label)
    )
  );
  return map;
}

/* ----------------------------------------------------------------- state -- */

/**
 * A parent's stored value is kept equal to its roll-up, so the stored map and
 * the rendered tri-state can never drift. Call after any mutation.
 */
export function normalize(
  roots: MatrixNode[],
  state: ColumnState
): ColumnState {
  const next: ColumnState = { ...state };

  const visit = (node: MatrixNode): boolean => {
    if (isLeaf(node)) {
      const value = next[node.path] === true;
      next[node.path] = value;
      return value;
    }
    const childValues = node.children.map(visit);
    const value = childValues.some(Boolean);
    next[node.path] = value;
    return value;
  };

  roots.forEach(visit);
  return next;
}

/** Rendered state: stored for leaves, rolled up from children for parents. */
export function triStateOf(node: MatrixNode, state: ColumnState): TriState {
  if (isLeaf(node)) return state[node.path] === true;

  const childStates = node.children.map((child) => triStateOf(child, state));
  if (childStates.every((value) => value === true)) return true;
  if (childStates.some((value) => value !== false)) return "indeterminate";
  return false;
}

/** Toggling a node cascades down to every descendant, then re-rolls parents. */
export function setNodeValue(
  roots: MatrixNode[],
  state: ColumnState,
  node: MatrixNode,
  value: boolean
): ColumnState {
  const next: ColumnState = { ...state };
  const apply = (current: MatrixNode) => {
    next[current.path] = value;
    current.children.forEach(apply);
  };
  apply(node);
  return normalize(roots, next);
}

export function setManyValues(
  roots: MatrixNode[],
  state: ColumnState,
  nodes: MatrixNode[],
  value: boolean
): ColumnState {
  let next: ColumnState = { ...state };
  const apply = (current: MatrixNode) => {
    next[current.path] = value;
    current.children.forEach(apply);
  };
  nodes.forEach(apply);
  next = normalize(roots, next);
  return next;
}

/**
 * Organization column seed - what this client can actually see today.
 *
 * A leaf counts as present only when it AND every ancestor is active: an
 * inactive package hides its children regardless of their own flags, so the
 * effective surface is the conjunction down the path.
 */
export function seedOrganizationState(roots: MatrixNode[]): ColumnState {
  const state: ColumnState = {};
  const visit = (node: MatrixNode, ancestorsActive: boolean) => {
    const active = ancestorsActive && node.catalogueActive;
    if (isLeaf(node)) state[node.path] = active;
    node.children.forEach((child) => visit(child, active));
  };
  roots.forEach((node) => visit(node, true));
  return normalize(roots, state);
}

/**
 * Persona column seed, read from the sparse `lock_roles_with_modules`
 * response. Only sub-function `enabled` is a real per-role grant; a function's
 * own `enabled` is used only where the catalogue gives that function no
 * actions, in which case the function itself is the leaf.
 */
export function seedPersonaState(
  roots: MatrixNode[],
  role: RoleWithModules | undefined
): ColumnState {
  const grantedActions = new Set<string>();
  const grantedFunctions = new Set<string>();

  (role?.modules || []).forEach((module) => {
    const moduleId = module.module_id ?? module.id;
    (module.functions || []).forEach((fn) => {
      const functionId = fn.function_id ?? fn.id;
      const functionPath = `m-${moduleId}.f-${functionId}`;
      if (fn.enabled) grantedFunctions.add(functionPath);
      (fn.sub_functions || []).forEach((sub) => {
        const subId = sub.sub_function_id ?? sub.id;
        if (sub.enabled) grantedActions.add(`${functionPath}.s-${subId}`);
      });
    });
  });

  const state: ColumnState = {};
  walk(roots, (node) => {
    if (!isLeaf(node)) return;
    state[node.path] =
      node.kind === "action"
        ? grantedActions.has(node.path)
        : grantedFunctions.has(node.path);
  });

  return normalize(roots, state);
}

/* ------------------------------------------------------------------ diff -- */

export interface LeafChange {
  path: string;
  label: string;
  groupLabels: string[];
  from: boolean;
  to: boolean;
}

/** Leaf level diff. Parents are roll-ups, so leaves carry the whole change. */
export function diffColumn(
  roots: MatrixNode[],
  before: ColumnState,
  after: ColumnState
): LeafChange[] {
  const groups = ancestorLabels(roots);
  const changes: LeafChange[] = [];

  flattenLeaves(roots).forEach((leaf) => {
    const from = before[leaf.path] === true;
    const to = after[leaf.path] === true;
    if (from === to) return;
    changes.push({
      path: leaf.path,
      label: leaf.label,
      groupLabels: groups.get(leaf.path) || [],
      from,
      to,
    });
  });

  return changes;
}

export function countEnabledLeaves(
  roots: MatrixNode[],
  state: ColumnState
): number {
  return flattenLeaves(roots).filter((leaf) => state[leaf.path] === true)
    .length;
}

/* ------------------------------------------------------- wire conversion -- */

/**
 * The save format normalizes every action name into one of five CRUD keys by
 * substring match. Kept byte for byte in step with
 * `roleService.updateRoleWithModules` so this screen writes what the existing
 * role screens write - including the matching order, which is significant.
 */
export function normalizeActionKey(name: string): string {
  const key = (name || "").toLowerCase();
  if (key.includes("all") || key.includes("index")) return "all";
  if (key.includes("create") || key.includes("new")) return "create";
  if (key.includes("show") || key.includes("view") || key.includes("read"))
    return "show";
  if (key.includes("update") || key.includes("edit")) return "update";
  if (key.includes("destroy") || key.includes("delete")) return "destroy";
  return key;
}

export interface ActionCollision {
  packageLabel: string;
  subPackageLabel: string;
  actionKey: string;
  actions: string[];
}

/**
 * Two enabled actions under one sub-package that normalize to the same CRUD
 * key silently overwrite each other on save. Surfaced in the preview rather
 * than lost.
 */
export function detectActionCollisions(
  roots: MatrixNode[],
  state: ColumnState
): ActionCollision[] {
  const collisions: ActionCollision[] = [];

  roots.forEach((pkg) => {
    pkg.children.forEach((subPkg) => {
      const buckets = new Map<string, string[]>();
      subPkg.children.forEach((action) => {
        if (state[action.path] !== true) return;
        const key = normalizeActionKey(action.wireName || action.label);
        buckets.set(key, [...(buckets.get(key) || []), action.label]);
      });
      buckets.forEach((actions, actionKey) => {
        if (actions.length > 1) {
          collisions.push({
            packageLabel: pkg.label,
            subPackageLabel: subPkg.label,
            actionKey,
            actions,
          });
        }
      });
    });
  });

  return collisions;
}

export interface FunctionKeyCollision {
  wireKey: string;
  owners: string[];
}

/**
 * `permissions_hash` is keyed on the sub-package's action name alone, with no
 * package segment, so two sub-packages in different packages sharing a key
 * share one grant.
 */
export function detectSubPackageKeyCollisions(
  roots: MatrixNode[],
  state: ColumnState
): FunctionKeyCollision[] {
  const buckets = new Map<string, string[]>();

  roots.forEach((pkg) => {
    pkg.children.forEach((subPkg) => {
      if (triStateOf(subPkg, state) === false) return;
      const key = subPkg.wireName || slug(subPkg.label);
      if (!key) return;
      buckets.set(key, [
        ...(buckets.get(key) || []),
        `${pkg.label} / ${subPkg.label}`,
      ]);
    });
  });

  const collisions: FunctionKeyCollision[] = [];
  buckets.forEach((owners, wireKey) => {
    if (owners.length > 1) collisions.push({ wireKey, owners });
  });
  return collisions;
}

/**
 * Projects a persona column back onto the shape
 * `roleService.updateRoleWithModules` expects, so the wire format is
 * unchanged from the current role screens.
 */
export function toRoleWithModules(
  roots: MatrixNode[],
  state: ColumnState,
  role: RoleWithModules
): RoleWithModules {
  return {
    ...role,
    modules: roots.map((pkg) => ({
      id: pkg.id,
      module_id: pkg.id,
      name: pkg.label,
      enabled: triStateOf(pkg, state) !== false,
      functions: pkg.children.map((subPkg) => ({
        id: subPkg.id,
        function_id: subPkg.id,
        function_name: subPkg.label,
        action_name: subPkg.wireName,
        enabled: triStateOf(subPkg, state) !== false,
        sub_functions: subPkg.children.map((action) => ({
          id: action.id,
          sub_function_id: action.id,
          sub_function_name: action.wireName || action.label,
          enabled: state[action.path] === true,
        })),
      })),
    })),
  };
}

/* ---------------------------------------------------------------- search -- */

/** Keeps a node when it matches, or when any descendant does. */
export function filterTree(roots: MatrixNode[], query: string): MatrixNode[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return roots;

  const matches = (node: MatrixNode) =>
    node.label.toLowerCase().includes(needle) ||
    node.wireName.toLowerCase().includes(needle);

  const prune = (node: MatrixNode): MatrixNode | null => {
    // A hit keeps its whole subtree, so matching a package still shows the
    // actions underneath it rather than an empty row.
    if (matches(node)) return node;
    const children = node.children
      .map(prune)
      .filter((child): child is MatrixNode => child !== null);
    return children.length > 0 ? { ...node, children } : null;
  };

  return roots
    .map(prune)
    .filter((node): node is MatrixNode => node !== null);
}

/** Every path that has children - used by "expand all". */
export function allParentPaths(roots: MatrixNode[]): string[] {
  const paths: string[] = [];
  walk(roots, (node) => {
    if (!isLeaf(node)) paths.push(node.path);
  });
  return paths;
}

/**
 * Every path touched by a change - the changed leaves plus their ancestors -
 * so a collapsed parent can still show that something beneath it moved.
 */
export function changedPathSet(
  roots: MatrixNode[],
  before: ColumnState,
  after: ColumnState
): Set<string> {
  const touched = new Set<string>();

  walk(roots, (node, ancestors) => {
    if (!isLeaf(node)) return;
    if ((before[node.path] === true) === (after[node.path] === true)) return;
    touched.add(node.path);
    ancestors.forEach((ancestor) => touched.add(ancestor.path));
  });

  return touched;
}

/**
 * All tri-states for a column in one bottom-up pass.
 *
 * `triStateOf` recurses from the node downward, so calling it per rendered row
 * is quadratic inside a subtree. The matrix can hold a few thousand nodes
 * across half a dozen columns, so it is computed once per column instead.
 */
export function computeTriStates(
  roots: MatrixNode[],
  state: ColumnState
): Record<string, TriState> {
  const result: Record<string, TriState> = {};

  const visit = (node: MatrixNode): TriState => {
    if (isLeaf(node)) {
      const value = state[node.path] === true;
      result[node.path] = value;
      return value;
    }

    const childStates = node.children.map(visit);
    let value: TriState;
    if (childStates.every((child) => child === true)) value = true;
    else if (childStates.some((child) => child !== false))
      value = "indeterminate";
    else value = false;

    result[node.path] = value;
    return value;
  };

  roots.forEach(visit);
  return result;
}
