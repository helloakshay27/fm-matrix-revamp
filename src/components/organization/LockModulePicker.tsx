import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  Check,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Loader2,
  RefreshCw,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { useApiConfig } from "@/hooks/useApiConfig";
import { ModuleTabStrip } from "./ModuleTabStrip";

export interface LockModuleFunction {
  name: string;
  action_name: string;
  parent_function?: string | null;
  module_name: string;
  actions: string[];
}

export interface LockModuleSelection {
  product_type: string;
  selection: {
    modules: Array<{
      name: string;
      functions?: Array<{ name: string; sub_functions?: string[] }>;
    }>;
  };
}

interface Tree {
  roots: LockModuleFunction[];
  children: Record<string, LockModuleFunction[]>;
  byAction: Record<string, LockModuleFunction>;
}

const keyOf = (mod: string, fn: LockModuleFunction) =>
  `${mod}::${fn.action_name}`;

const buildTree = (fns: LockModuleFunction[]): Tree => {
  const byAction: Record<string, LockModuleFunction> = {};
  const children: Record<string, LockModuleFunction[]> = {};
  const roots: LockModuleFunction[] = [];
  fns.forEach((f) => (byAction[f.action_name] = f));
  fns.forEach((f) => {
    if (f.parent_function && byAction[f.parent_function]) {
      (children[f.parent_function] ||= []).push(f);
    } else {
      roots.push(f);
    }
  });
  return { roots, children, byAction };
};

const descendantsOf = (
  tree: Tree,
  fn: LockModuleFunction
): LockModuleFunction[] =>
  (tree.children[fn.action_name] || []).flatMap((k) => [
    k,
    ...descendantsOf(tree, k),
  ]);

const ancestorsOf = (tree: Tree, fn: LockModuleFunction) => {
  const out: LockModuleFunction[] = [];
  let p = fn.parent_function ? tree.byAction[fn.parent_function] : undefined;
  while (p) {
    out.push(p);
    p = p.parent_function ? tree.byAction[p.parent_function] : undefined;
  }
  return out;
};

// Template is fixed to "fm"
const PRODUCT_TYPE = "fm";

// Matrix column sizing (px)
const NAME_COL_MIN = 260;
const ENABLED_COL = 88;
const ACTION_COL = 80;

// Known actions render in this order; anything else follows alphabetically
const ACTION_ORDER = ["create", "destroy", "show", "update"];
const sortActions = (a: string, b: string) => {
  const ia = ACTION_ORDER.indexOf(a);
  const ib = ACTION_ORDER.indexOf(b);
  if (ia !== -1 || ib !== -1) {
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  }
  return a.localeCompare(b);
};

interface Props {
  disabled?: boolean;
  /** Show everything read-only (details page); hides bulk controls */
  readOnly?: boolean;
  /** Pre-check the modules/functions/actions already configured for this org */
  organizationId?: number | string;
  onChange?: (payload: LockModuleSelection[]) => void;
}

interface OrganizationModulesResponse {
  products?: Array<{
    product_type: string;
    modules?: Array<{
      name: string;
      active?: number | boolean;
      functions?: Array<{
        action_name: string;
        active?: number | boolean;
        sub_functions?: Array<{
          name: string;
          sub_function_name?: string;
          active?: number | boolean;
        }>;
      }>;
    }>;
  }>;
}

const isOn = (v: number | boolean | undefined) =>
  v === undefined || v === true || v === 1;

export const LockModulePicker: React.FC<Props> = ({
  disabled: disabledProp,
  readOnly = false,
  organizationId,
  onChange,
}) => {
  const disabled = disabledProp || readOnly;
  const { getFullUrl, getAuthHeader } = useApiConfig();

  const [moduleNames, setModuleNames] = useState<string[]>([]);
  const [activeModule, setActiveModule] = useState<string | null>(null);
  const [fnsByModule, setFnsByModule] = useState<
    Record<string, LockModuleFunction[]>
  >({});
  const [trees, setTrees] = useState<Record<string, Tree>>({});
  const [selected, setSelected] = useState<Record<string, string[]>>({});
  const [loadingModules, setLoadingModules] = useState(false);
  const [loadingModule, setLoadingModule] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  // View-only state: collapsed parent rows, keyed like `selected`
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  // Edit mode: the payload is only reported once the org's current modules have
  // loaded, so a failed load can never wipe the saved configuration.
  const [presetReady, setPresetReady] = useState(organizationId === undefined);

  const api = useCallback(
    async (path: string, params: Array<[string, string]> = []) => {
      const qs = new URLSearchParams();
      params.forEach(([k, v]) => qs.append(k, v));
      const url = getFullUrl(
        `/lock_module_templates/${PRODUCT_TYPE}/${path}${qs.toString() ? `?${qs.toString()}` : ""}`
      );
      const res = await fetch(url, {
        headers: { Accept: "application/json", Authorization: getAuthHeader() },
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.message || `Request failed (${res.status})`);
      }
      return body;
    },
    [getFullUrl, getAuthHeader]
  );

  // Fetch the org's configured modules and pre-check them. Functions for every
  // configured module are loaded up-front so the payload always includes them.
  const applyOrganizationPreset = useCallback(
    async (names: string[]): Promise<boolean> => {
      if (organizationId === undefined || organizationId === null) return true;
      try {
        const qs = new URLSearchParams({
          organization_id: String(organizationId),
          product_type: PRODUCT_TYPE,
        });
        const res = await fetch(
          getFullUrl(
            `/lock_module_templates/organization_modules.json?${qs.toString()}`
          ),
          {
            headers: {
              Accept: "application/json",
              Authorization: getAuthHeader(),
            },
          }
        );
        if (!res.ok) throw new Error(`Request failed (${res.status})`);
        const body: OrganizationModulesResponse = await res.json();
        const product =
          body.products?.find((p) => p.product_type === PRODUCT_TYPE) ||
          body.products?.[0];

        // module -> action_name -> configured actions
        const configured: Record<string, Record<string, string[]>> = {};
        (product?.modules || [])
          .filter((m) => isOn(m.active) && names.includes(m.name))
          .forEach((m) => {
            configured[m.name] = {};
            (m.functions || [])
              .filter((f) => isOn(f.active))
              .forEach((f) => {
                configured[m.name][f.action_name] = (f.sub_functions || [])
                  .filter((sf) => isOn(sf.active))
                  .map((sf) => sf.sub_function_name || sf.name);
              });
          });

        const mods = Object.keys(configured);
        if (!mods.length) return true;

        const data = await api(
          "functions.json",
          mods.map((m) => ["module_names[]", m] as [string, string])
        );
        const all: LockModuleFunction[] = data.functions || [];
        const fnMap: Record<string, LockModuleFunction[]> = {};
        const treeMap: Record<string, Tree> = {};
        const preset: Record<string, string[]> = {};
        mods.forEach((m) => {
          const fns = all.filter((f) => f.module_name === m);
          fnMap[m] = fns;
          treeMap[m] = buildTree(fns);
          fns.forEach((f) => {
            const acts = configured[m][f.action_name];
            if (acts) {
              preset[keyOf(m, f)] = f.actions.filter((a) => acts.includes(a));
            }
          });
        });
        setFnsByModule((p) => ({ ...p, ...fnMap }));
        setTrees((p) => ({ ...p, ...treeMap }));
        setSelected(preset);
        return true;
      } catch (e: any) {
        toast.error(e.message || "Failed to load configured modules");
        return false;
      }
    },
    [organizationId, api, getFullUrl, getAuthHeader]
  );

  const loadModules = useCallback(async () => {
    setLoadingModules(true);
    setActiveModule(null);
    setFnsByModule({});
    setTrees({});
    setSelected({});
    setPresetReady(false);
    try {
      const data = await api("module_names.json");
      const names: string[] = data.module_names || [];
      const ok = await applyOrganizationPreset(names);
      setPresetReady(ok);
      setModuleNames(names);
    } catch (e: any) {
      setModuleNames([]);
      toast.error(e.message || "Failed to load modules");
    } finally {
      setLoadingModules(false);
    }
  }, [api, applyOrganizationPreset]);

  // Load once on mount
  useEffect(() => {
    loadModules();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadFunctions = async (name: string) => {
    if (fnsByModule[name]) return fnsByModule[name];
    setLoadingModule(name);
    try {
      const data = await api("functions.json", [["module_names[]", name]]);
      const fns: LockModuleFunction[] = (data.functions || []).filter(
        (f: LockModuleFunction) => f.module_name === name
      );
      setFnsByModule((p) => ({ ...p, [name]: fns }));
      setTrees((p) => ({ ...p, [name]: buildTree(fns) }));
      return fns;
    } finally {
      setLoadingModule(null);
    }
  };

  const activate = async (name: string) => {
    setActiveModule(name);
    setSearch("");
    try {
      await loadFunctions(name);
    } catch (e: any) {
      toast.error(e.message || "Failed to load functions");
    }
  };

  // Open the first module once the list is available
  useEffect(() => {
    if (moduleNames.length > 0 && !activeModule) activate(moduleNames[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moduleNames, activeModule]);

  const toggleFn = (mod: string, actionName: string, checked: boolean) => {
    const tree = trees[mod];
    const fn = tree.byAction[actionName];
    setSelected((prev) => {
      const next = { ...prev };
      if (checked) {
        [...ancestorsOf(tree, fn), fn, ...descendantsOf(tree, fn)].forEach(
          (f) => {
            if (!next[keyOf(mod, f)]) next[keyOf(mod, f)] = f.actions.slice();
          }
        );
      } else {
        [fn, ...descendantsOf(tree, fn)].forEach((f) => {
          delete next[keyOf(mod, f)];
        });
      }
      return next;
    });
  };

  const toggleAction = (
    mod: string,
    fn: LockModuleFunction,
    action: string
  ) => {
    const key = keyOf(mod, fn);
    setSelected((prev) => {
      const cur = prev[key] || [];
      const nextActs = cur.includes(action)
        ? cur.filter((a) => a !== action)
        : [...cur, action];
      const next = { ...prev };
      if (nextActs.length) next[key] = nextActs;
      else delete next[key];
      return next;
    });
  };

  // Enable (all functions with all actions) or clear a whole module
  const setAllInModule = (name: string, all: boolean) => {
    const fns = fnsByModule[name] || [];
    setSelected((prev) => {
      const next = { ...prev };
      fns.forEach((f) => {
        if (all) next[keyOf(name, f)] = f.actions.slice();
        else delete next[keyOf(name, f)];
      });
      return next;
    });
  };

  const isAllEnabled = (name: string) => {
    const fns = fnsByModule[name] || [];
    return (
      fns.length > 0 &&
      fns.every((f) => selected[keyOf(name, f)]?.length === f.actions.length)
    );
  };

  const countFor = (name: string) =>
    (fnsByModule[name] || []).filter((f) => selected[keyOf(name, f)]).length;

  // Same structure as the reference lock_module_picker.html
  const payload = useMemo<LockModuleSelection[]>(() => {
    const modules = moduleNames
      .filter((name) => fnsByModule[name])
      .map((name) => {
        const fns = fnsByModule[name];
        const chosen = fns.filter((f) => selected[keyOf(name, f)]);
        if (!chosen.length) return null;
        const everything =
          chosen.length === fns.length &&
          chosen.every(
            (f) => selected[keyOf(name, f)].length === f.actions.length
          );
        if (everything) return { name };
        return {
          name,
          functions: chosen.map((f) => {
            const acts = selected[keyOf(name, f)];
            return acts.length === f.actions.length
              ? { name: f.action_name }
              : { name: f.action_name, sub_functions: acts };
          }),
        };
      })
      .filter(Boolean) as LockModuleSelection["selection"]["modules"];

    return modules.length
      ? [{ product_type: PRODUCT_TYPE, selection: { modules } }]
      : [];
  }, [moduleNames, fnsByModule, selected]);

  useEffect(() => {
    if (!onChange) return;
    if (!presetReady) return;
    onChange(payload);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payload, presetReady]);

  // Flattened, search-filtered rows for the active module
  const rows = useMemo(() => {
    if (!activeModule || !trees[activeModule]) return [];
    const tree = trees[activeModule];
    const term = search.trim().toLowerCase();
    const nameMatches = (f: LockModuleFunction) =>
      f.name.toLowerCase().includes(term);
    const matches = (f: LockModuleFunction): boolean =>
      !term ||
      nameMatches(f) ||
      (tree.children[f.action_name] || []).some(matches);

    const out: Array<{ fn: LockModuleFunction; depth: number }> = [];
    const walk = (f: LockModuleFunction, depth: number, parentHit: boolean) => {
      out.push({ fn: f, depth });
      // Collapse only applies when not searching, so matches are never hidden
      if (!term && collapsed[keyOf(activeModule, f)]) return;
      const hit = parentHit || !term || nameMatches(f);
      (tree.children[f.action_name] || [])
        .filter((k) => hit || matches(k))
        .forEach((k) => walk(k, depth + 1, hit));
    };
    tree.roots.filter(matches).forEach((r) => walk(r, 0, false));
    return out;
  }, [activeModule, trees, search, collapsed]);

  const totalSelectedFns = Object.keys(selected).length;
  const totalSelectedModules = moduleNames.filter(
    (n) => countFor(n) > 0
  ).length;
  const activeFns = useMemo(
    () => (activeModule ? fnsByModule[activeModule] || [] : []),
    [activeModule, fnsByModule]
  );
  const activeTree = activeModule ? trees[activeModule] : undefined;

  // Union of every action available in the active module -> matrix columns
  const actionCols = useMemo(() => {
    const set = new Set<string>();
    activeFns.forEach((f) => f.actions.forEach((a) => set.add(a)));
    return Array.from(set).sort(sortActions);
  }, [activeFns]);

  const gridTemplateColumns = `minmax(${NAME_COL_MIN}px, 1fr) ${ENABLED_COL}px repeat(${actionCols.length}, ${ACTION_COL}px)`;
  const matrixMinWidth =
    NAME_COL_MIN + ENABLED_COL + actionCols.length * ACTION_COL;

  const parentKeys = useMemo(
    () =>
      activeModule && activeTree
        ? Object.keys(activeTree.children).map((a) => `${activeModule}::${a}`)
        : [],
    [activeModule, activeTree]
  );
  const anyExpanded = parentKeys.some((k) => !collapsed[k]);
  const setAllCollapsed = (value: boolean) =>
    setCollapsed((prev) => {
      const next = { ...prev };
      parentKeys.forEach((k) => (next[k] = value));
      return next;
    });

  if (loadingModules) {
    return (
      <div className="flex items-center gap-2 text-sm text-gray-500 py-6 justify-center">
        <Loader2 className="w-4 h-4 animate-spin text-brand" /> Loading
        modules...
      </div>
    );
  }

  if (moduleNames.length === 0) {
    return (
      <div className="flex items-center gap-3 text-sm text-gray-500">
        No modules available.
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={loadModules}
          disabled={disabled}
          className="border-brand text-brand hover:bg-brand-selected"
        >
          <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Retry
        </Button>
      </div>
    );
  }

  const enabledCount = activeModule ? countFor(activeModule) : 0;
  const allEnabled = activeModule ? isAllEnabled(activeModule) : false;
  const bulkDisabled =
    disabled || !activeModule || loadingModule === activeModule || !activeFns.length;
  const isSearching = search.trim().length > 0;

  return (
    <div className="space-y-3">
      {organizationId !== undefined && !presetReady && !readOnly && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-brand-warning bg-brand-warning-light/60 px-3 py-2 text-[13px] text-gray-700">
          <span>
            Couldn't load this organization's current modules. Module changes
            won't be saved until they load.
          </span>
          <button
            type="button"
            onClick={loadModules}
            className="inline-flex items-center gap-1.5 font-medium text-gray-900 hover:underline"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      )}

      {/* Module navigation */}
      <div className="flex items-center justify-between gap-3">
        <ModuleTabStrip
          tabs={moduleNames.map((name) => ({ name, count: countFor(name) }))}
          active={activeModule}
          onSelect={activate}
        />
        <span className="hidden md:block shrink-0 whitespace-nowrap text-xs text-gray-500">
          {totalSelectedFns === 0
            ? "Nothing selected yet"
            : `${totalSelectedModules}/${moduleNames.length} modules · ${totalSelectedFns} functions`}
        </span>
      </div>

      {activeModule && (
        <div className="rounded-lg border border-gray-200 bg-white">
          {/* Module summary + toolbar (kept apart from the matrix) */}
          <div className="flex flex-col gap-3 px-4 py-3 border-b border-gray-200 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <h3 className="text-sm font-semibold text-gray-900">
                {activeModule}
              </h3>
              <div className="flex items-center gap-3 text-xs text-gray-500">
                <span>{activeFns.length} functions</span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-success" />
                  {enabledCount} enabled
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-gray-300" />
                  {activeFns.length - enabledCount} disabled
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-56">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                <Input
                  placeholder="Search functions"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-8 h-8 bg-white border-gray-200 text-[13px]"
                />
              </div>
              {parentKeys.length > 0 && !isSearching && (
                <button
                  type="button"
                  onClick={() => setAllCollapsed(anyExpanded)}
                  title={anyExpanded ? "Collapse all groups" : "Expand all groups"}
                  className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md border border-gray-200 bg-white text-[13px] font-medium text-gray-600 hover:text-gray-900 hover:border-gray-300 transition-colors"
                >
                  {anyExpanded ? (
                    <ChevronsDownUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronsUpDown className="w-3.5 h-3.5" />
                  )}
                  {anyExpanded ? "Collapse" : "Expand"}
                </button>
              )}

              <span className="hidden sm:block w-px h-5 bg-gray-200" />

              {readOnly ? (
                <span className="inline-flex items-center h-8 px-2.5 rounded-md bg-gray-100 text-[12px] font-medium text-gray-500">
                  Read only
                </span>
              ) : (
                <>
              {/* Bulk: one switch drives Enable all / Disable all */}
              <label
                className={`inline-flex items-center gap-2.5 h-8 pl-3 pr-2 rounded-md border transition-colors select-none ${
                  bulkDisabled
                    ? "border-gray-200 bg-gray-50 cursor-not-allowed"
                    : allEnabled
                      ? "border-brand/40 bg-brand-selected cursor-pointer"
                      : "border-gray-200 bg-white cursor-pointer hover:border-gray-300"
                }`}
              >
                <span className="flex flex-col leading-none">
                  <span className="text-[13px] font-medium text-gray-800">
                    {allEnabled ? "All enabled" : "Enable all"}
                  </span>
                </span>
                {!allEnabled && enabledCount > 0 && (
                  <span className="text-[11px] font-medium text-gray-500 tabular-nums">
                    {enabledCount}/{activeFns.length}
                  </span>
                )}
                <Switch
                  checked={allEnabled}
                  onCheckedChange={(c) => setAllInModule(activeModule, c)}
                  disabled={bulkDisabled}
                  aria-label={
                    allEnabled
                      ? `Disable all functions in ${activeModule}`
                      : `Enable all functions in ${activeModule}`
                  }
                  className="scale-[0.8]"
                />
              </label>
              {enabledCount > 0 && !allEnabled && (
                <button
                  type="button"
                  onClick={() => setAllInModule(activeModule, false)}
                  disabled={bulkDisabled}
                  className="h-8 px-2 text-[13px] font-medium text-gray-500 hover:text-gray-900 underline-offset-2 hover:underline"
                >
                  Clear
                </button>
              )}
                </>
              )}
            </div>
          </div>

          {/* Permission matrix */}
          <div className="relative max-h-[560px] overflow-auto rounded-b-lg">
            <div style={{ minWidth: matrixMinWidth }}>
              {/* Header */}
              <div
                className="grid sticky top-0 z-20 bg-gray-50 border-b border-gray-200 text-[11px] font-semibold uppercase tracking-wide text-gray-500"
                style={{ gridTemplateColumns }}
              >
                <div className="sticky left-0 z-10 bg-gray-50 px-4 py-2.5">
                  Function / Sub-function
                </div>
                <div className="py-2.5 text-center border-x border-gray-200 bg-gray-100/70">
                  Enabled
                </div>
                {actionCols.map((a) => (
                  <div key={a} className="py-2.5 text-center">
                    {a.replace(/_/g, " ")}
                  </div>
                ))}
              </div>

              {loadingModule === activeModule ? (
                <div className="flex items-center justify-center gap-2 py-12 text-sm text-gray-500">
                  <Loader2 className="w-4 h-4 animate-spin text-brand" />
                  Loading functions...
                </div>
              ) : rows.length === 0 ? (
                <div className="py-12 text-center text-sm text-gray-500">
                  {isSearching
                    ? "No matching functions found"
                    : "No functions found for this module"}
                </div>
              ) : (
                rows.map(({ fn, depth }, index) => {
                  const key = keyOf(activeModule, fn);
                  const acts = selected[key];
                  const on = !!acts;
                  const childCount = (
                    activeTree?.children[fn.action_name] || []
                  ).length;
                  const hasChildren = childCount > 0;
                  const isOpen = isSearching || !collapsed[key];
                  const isTopLevel = depth === 0;

                  return (
                    <div
                      key={fn.action_name}
                      className={`group grid bg-white hover:bg-gray-50 transition-colors ${
                        index > 0
                          ? isTopLevel
                            ? "border-t border-gray-200"
                            : "border-t border-gray-100"
                          : ""
                      }`}
                      style={{ gridTemplateColumns }}
                    >
                      {/* Name (sticky so it stays readable when scrolling sideways) */}
                      <div
                        className="sticky left-0 z-10 bg-inherit flex items-center gap-1.5 min-w-0 h-11 pr-3"
                        style={{ paddingLeft: 12 + depth * 22 }}
                      >
                        {hasChildren ? (
                          <button
                            type="button"
                            aria-expanded={isOpen}
                            aria-label={`${isOpen ? "Collapse" : "Expand"} ${fn.name}`}
                            onClick={() =>
                              setCollapsed((p) => ({ ...p, [key]: isOpen }))
                            }
                            disabled={isSearching}
                            className="w-5 h-5 shrink-0 rounded flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-200/70 disabled:hover:bg-transparent transition-colors"
                          >
                            <ChevronRight
                              className={`w-3.5 h-3.5 transition-transform ${
                                isOpen ? "rotate-90" : ""
                              }`}
                            />
                          </button>
                        ) : (
                          <span className="w-5 shrink-0" />
                        )}
                        <span
                          className={`truncate text-[13px] ${
                            hasChildren || isTopLevel
                              ? "font-semibold"
                              : "font-normal"
                          } ${on ? "text-gray-900" : "text-gray-500"}`}
                        >
                          {fn.name}
                        </span>
                        {hasChildren && (
                          <span className="shrink-0 text-[11px] text-gray-400 tabular-nums">
                            ({childCount})
                          </span>
                        )}
                      </div>

                      {/* Enabled */}
                      <div className="flex items-center justify-center border-x border-gray-100 bg-gray-500/[0.03]">
                        {readOnly ? (
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                              on ? "text-brand-success" : "text-gray-400"
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                on ? "bg-brand-success" : "bg-gray-300"
                              }`}
                            />
                            {on ? "On" : "Off"}
                          </span>
                        ) : (
                          <Switch
                            checked={on}
                            onCheckedChange={(c) =>
                              toggleFn(activeModule, fn.action_name, c)
                            }
                            disabled={disabled}
                            aria-label={`Enable ${fn.name}`}
                            className="scale-[0.8]"
                          />
                        )}
                      </div>

                      {/* Action permissions */}
                      {actionCols.map((a) => {
                        if (!fn.actions.includes(a)) {
                          return (
                            <div
                              key={a}
                              className="flex items-center justify-center text-gray-300 text-xs"
                              aria-hidden
                            >
                              –
                            </div>
                          );
                        }
                        const active = !!acts?.includes(a);
                        const canToggle = !disabled && on;
                        return (
                          <label
                            key={a}
                            className={`relative flex items-center justify-center ${
                              canToggle
                                ? "cursor-pointer"
                                : readOnly
                                  ? "cursor-default"
                                  : "cursor-not-allowed"
                            }`}
                            title={
                              on || readOnly
                                ? undefined
                                : "Enable the function to set actions"
                            }
                          >
                            <input
                              type="checkbox"
                              className="peer sr-only"
                              checked={active}
                              disabled={!canToggle}
                              onChange={() => toggleAction(activeModule, fn, a)}
                              aria-label={`${fn.name} ${a}`}
                            />
                            <span
                              aria-hidden
                              className={`flex h-4 w-4 items-center justify-center rounded-[4px] border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-brand/30 ${
                                !on
                                  ? "border-gray-200 bg-gray-50"
                                  : active
                                    ? "border-brand bg-brand text-white"
                                    : "border-gray-300 bg-white hover:border-brand"
                              }`}
                            >
                              {on && active && (
                                <Check className="h-3 w-3" strokeWidth={3} />
                              )}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
