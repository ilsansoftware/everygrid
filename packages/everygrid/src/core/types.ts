import React from 'react';

// Recursive tree of searchable keys (child keys under each key) for search autocomplete.
export interface KeyTree { [key: string]: KeyTree }

/** Loading/indexing progress for a mounted target — returned by `Everygrid.getLoadProgress(id)`
 *  so a host (tab bar, shell) can show a grid's progress even while that grid's view is hidden. */
export interface GridLoadProgress {
  /** True while the grid is still streaming/indexing its data. */
  active: boolean;
  /** Indexing percent 0–100, or -1 when indeterminate (streaming with an unknown total). */
  percent: number;
  /** Rows loaded/streamed so far. */
  rowsLoaded: number;
  /** Engine stage, when known. */
  stage?: 'indexing' | 'ready';
}

/**
 * One grid. Besides its identity (`id`, `title`) a target carries every per-grid option, so a
 * grid is configured in one place instead of naming its id under each feature. Single-value
 * options take a shorthand (`rowKey: "id"`, `checkbox: "id"`, `editableCols: [...]`).
 *
 * The older per-feature form (`pagination: [{id, …}]` at the root) is still accepted; the two are
 * merged at construction with the target's own entry winning — see `normalizeOptions`.
 */
export interface GridTargetConfig {
  id: string;
  title?: string;
  data?: Record<string, unknown>[];
  /** Fields rendered as links. */
  links?: string[];
  /** Field (or fields) that identify a row to the outside world — see `GridRowKeyConfig`. */
  rowKey?: string | string[];
  rowActions?: Omit<GridRowActionsConfig, 'id'>;
  toolbar?: Omit<GridToolbarConfig, 'id'>;
  /** Fields the reader may edit. */
  editableCols?: string[];
  /** Checkbox column: the field whose values `checkedValues()` reports, or the full config. */
  checkbox?: string | Omit<GridCheckboxConfig, 'id'>;
  colors?: Omit<GridColorConfig, 'id'>;
  /** Fields the narrow (mobile) layout shows by default. */
  mobileColumns?: string[];
  pagination?: Omit<GridPaginationConfig, 'id'>;
  virtualScroll?: Omit<GridVirtualScrollConfig, 'id'>;
  dataLimit?: Omit<GridDataLimitConfig, 'id'>;
  /** Column labels for this grid only: `locale → field → label` (the root `columnI18n` also
   *  holds `common` entries shared by every grid). */
  columnI18n?: Record<string, Record<string, string>>;
}

/**
 * Localized column display names: `locale → ('common' | gridId) → field → label`.
 * A grid id's entry overrides `common`; any field with no entry falls back to the raw field key.
 * Only display and the search-suggestion label use this — queries stay in real field keys, so WASM,
 * the JS matcher, and highlight are untouched and locale can switch with no query rewriting.
 */
export type ColumnI18n = Record<string, Record<string, Record<string, string>>>;

export interface GridColumn {
  headerName: string;
  field: string;
  type?: string;
  width?: number;
  options?: string[];
  mapping?: string;
}

export interface EditableColConfig {
  id: string;
  cols: string[];
}

/**
 * Which field identifies a row to the outside world — what `GridHandle` reports as a row's `key`
 * and what `patch()` sends. Several fields make a composite key, joined with `|`. Without an
 * entry the key is the row's index in the loaded data.
 */
export interface GridRowKeyConfig {
  id: string;
  field: string | string[];
}

/**
 * Row-level editing per grid. `insertRow` puts a "+ row" button in the toolbar that adds an empty
 * row above the data rows — kept apart from the loaded data, so its rows and their indices stay
 * put until commit moves the new rows in (at the end). `deleteRow` puts a delete button on every
 * row; a deleted row stays on screen, struck through, until commit removes it or revert brings it
 * back. An inserted row is simply dropped by revert. Both show up in `GridHandle.changes()` /
 * `patch()`.
 */
export interface GridRowActionsConfig {
  id: string;
  insertRow?: boolean;
  deleteRow?: boolean;
}

/**
 * Default columns for the narrow (mobile) layout, where rows scroll horizontally and each carries a
 * detail button opening the whole row. `cols` lists the field keys to show until the user picks
 * their own (the mobile "Columns" action, same whitelist as desktop); with no entry every column
 * shows. Fields that do not exist are skipped.
 */
export interface GridMobileColumnsConfig {
  id: string;
  cols: string[];
}

export interface GridColorConfig {
  id: string;
  font?: {
    header?: string;
    body?: string;
  };
  bg?: {
    header?: string;
    body?: string;
  };
}

export interface ServerFetchParams {
  page: number;       // 0-based
  pageSize: number;
  sortField?: string;
  sortAsc?: boolean;
  filterText?: string;
}

export interface ServerFetchResult<T = Record<string, unknown>> {
  data: T[];
  total: number;      // total row count (for pagination)
}

export interface GridPaginationConfig {
  id: string;
  pageSize?: number;
  active?: boolean;
  position?: 'top' | 'bottom' | 'all';
  serverSide?: boolean;
  /**
   * Where the "Showing 1–5 of 10" line goes.
   * - `'strip'` (default) — the band between the toolbar and the table, so it shows even on a
   *   grid with a single page or no pagination at all.
   * - `'inline'` — inside the pagination bar, the layout used before that band existed.
   */
  rowCount?: 'strip' | 'inline';
}

/**
 * Virtual scrolling: renders only the rows in view instead of a whole page.
 * When active for a target, that target's pagination is ignored (the grid becomes one
 * continuous scroll over the full filtered result).
 *
 * Requires a fixed row height — variable-height rows are not supported in this mode.
 */
/** Options for a reload the host asks for — see `Everygrid.reload` / `reloadData`. */
export interface ReloadOptions {
  /**
   * The host asked for this reload, not the reader — leave the toolbar's reload button alone.
   * The data still loads with the usual loading UI.
   */
  silent?: boolean;
  /**
   * The incoming rows replace the previous result rather than refreshing it, so the body drops to
   * the loading state instead of showing rows that answer the old query.
   */
  discard?: boolean;
}

export interface GridVirtualScrollConfig {
  id: string;
  active?: boolean;
  /** Row height in px. Every row is forced to exactly this. Default 36. */
  rowHeight?: number;
  /** Extra rows rendered above and below the viewport. Default 6. */
  overscan?: number;
  /** Rows fetched from the engine per request. Default 200. */
  blockSize?: number;
}

/**
 * Caps how many rows a target loads into the browser. Loading a whole large dataset — into JS and
 * again into the WASM worker — can exceed a device's per-tab memory limit and crash the tab
 * (typical on phones). With a cap the grid loads only the first N rows and shows a banner instead.
 *
 * For genuinely large data the right answer is server-side pagination (`pagination.serverSide` +
 * `serverFetcher`); this is a safety net for when a full dataset reaches the client anyway.
 */
/**
 * Toolbar (search box + action buttons) per grid; `active: false` hides it. On by default.
 * `showConfig` adds a "config" button that opens the grid's effective configuration — every
 * config entry that names this grid — in the popup viewer. Off by default.
 */
export interface GridToolbarConfig {
  id: string;
  active?: boolean;
  showConfig?: boolean;
  /**
   * The "AI search" button beside the search box. It shows on every grid once a handler is
   * registered with `Everygrid.setAiSearch`; `false` (or `{active: false}`) hides it here.
   */
  aiSearch?: boolean | GridAiSearchConfig;
}

/** What the toolbar needs to offer AI search on one grid: the example chips and the call itself. */
export interface AiSearchOffer {
  examples: string[];
  /** Questions asked on this grid before, newest first — shown as chips and kept across reloads.
   *  A call, so browser storage is read when the dialog opens rather than on every grid render. */
  recent: () => string[];
  remember: (question: string) => void;
  forget: (question: string) => void;
  /** Resolves with the query to put in the search box. */
  run: (question: string, signal: AbortSignal) => Promise<string>;
}

export interface GridAiSearchConfig {
  active?: boolean;
  /** Example questions shown as chips in the dialog — one list, or one per locale (`{ko: […], en: […]}`). */
  examples?: string[] | Record<string, string[]>;
  /** Distinct sample values per column sent to the model so it matches the data's spelling. Default 5; 0 sends none. */
  sampleValues?: number;
}

export interface GridDataLimitConfig {
  id: string;
  /**
   * Hard cap on rows loaded. A number caps at exactly that; `'auto'` derives a device-appropriate
   * cap from reported RAM and whether the device looks mobile. Omit (or `active: false`) for no cap.
   */
  maxRows?: number | 'auto';
  active?: boolean;
}

export interface GridCheckboxConfig {
  id: string;
  mapping: string;
  active?: boolean;
}

export interface GridLinkConfig {
  id: string;
  cols: string[];
}

/** A grid instance as the library's own components see it — including the `_`-prefixed internals.
 *  Consumers get {@link EverygridPublic} (exported as `IEverygrid` from the package entry). */
export interface IEverygrid<T extends Record<string, unknown>> {
  options: GridOptions<T>;
  pinnedColumns: Set<string>;
  activeEditFields: Map<string, Set<string>>;
  sortConfig: Map<string, { field: string; direction: 'asc' | 'desc' | null }>;
  hiddenFieldsMap: Map<string, Set<string>>;
  exportState: Map<string, {done: number; total: number}>;
  commaSeparatedFields: Set<string>;
  linkFields: Set<string>;
  isExcelViewMode: boolean;
  activePopup: React.ReactElement | null;
  activePopupData: {data: unknown} | null;
  /** Title for the active detail popup — the field the cell belongs to, or undefined for a fallback. */
  activePopupTitle: string | null;
  activePopupSubtitle: string | null;
  activePopupSubtitleTitle: string | null;
  activePopupRow: unknown | null;
  activePopupRowKey: string | null;
  wasmReady: boolean;
  /** The search box's query as typed, `order by` clause included; `filterText` is its filter part. */
  searchText: string;
  filterText: string;
  checkedValues: Map<string, Set<unknown>>;
  _streamRows: Map<string, Record<string, unknown>[]>;
  _streamTotal: Map<string, number>;
  _processing: Map<string, boolean>;
  _wasmRawTotal: Map<string, number>;
  _wasmPageCache: Map<string, { rows: unknown[]; total: number }>;
  _dataSource: Map<string, string | (() => Promise<Record<string, unknown>[]>)>;
  _reloading: Map<string, 'button' | 'silent'>;
  reloadData(containerId: string): Promise<void>;
  _indexingStage: Map<string, 'indexing' | 'ready'>;
  _indexingProgress: Map<string, number>;
  _wasStreaming: Set<string>;
  /** Targets with a data load in flight, on any load path. */
  _loading: Set<string>;

  renderGrid(container: HTMLElement): void;


  resetCell(item: T, field: string, container: HTMLElement): void;

  syncRowHeights(container: HTMLElement): void;

  showPopup?(data: unknown, rowData?: unknown, title?: string): void;
  closePopup(): void;

  showTextPopup?(text: string, rowData?: unknown, title?: string): void;

  showEditPopup(rowData: Record<string, unknown>, field: string, data: unknown): void;

  updateData(rowData: Record<string, unknown>, field: string, value: unknown): void;

  updateColumnWidth(containerId: string, field: string, width: number): void;

  getCurrentWidths(containerId: string): Map<string, number>;

  isCellModified(rowData: T, field: string): boolean;

  isColumnNumeric(field: string): boolean;

  isColumnDate(field: string): boolean;

  isColumnObject(field: string): boolean;

  getDisplayItems(containerId: string, items: T[]): T[];

  getColumns(containerId: string, items: T[], isMobile?: boolean): GridColumn[];
  columnLabel(field: string, containerId: string): string;
  getMobileColumns(containerId: string): string[] | undefined;
  isColumnBoolean(field: string): boolean;
  getRowActions(containerId: string): {insertRow: boolean; deleteRow: boolean};
  hasToolbar(containerId: string): boolean;
  cancelAll(containerId: string): void;
  cancelCell(containerId: string, rowData: Record<string, unknown>, field: string): void;
  showsConfig(containerId: string): boolean;
  aiSearchFor(containerId: string, sample: unknown[]): AiSearchOffer | undefined;
  getTargetConfig(containerId: string): Record<string, unknown>;
  showConfig(container: HTMLElement): void;
  getCheckboxMapping(containerId: string): string | undefined;
  getCheckedValues(containerId: string): unknown[];
  getCheckedRows(containerId: string): T[];
  setChecked(containerId: string, values: unknown[], checked: boolean): void;
  clearChecked(containerId: string): void;
  insertRow(containerId: string, values?: Partial<T>, at?: number): T;
  getInsertedRows(): T[];
  deleteRow(containerId: string, rowData: T): void;
  restoreRow(containerId: string, rowData: T): void;
  isRowInserted(row: T): boolean;
  isRowDeleted(row: T): boolean;
  showMobileColumnSelector(allFields: string[], container: HTMLElement): void;
  showDiff(container: HTMLElement): void;
  showRowDetail(row: T, container: HTMLElement): void;

  getDataFields(containerId: string): string[];
  getSearchKeys(containerId: string, fallbackSample?: unknown[]): KeyTree;

  exportExcel(containerId: string, scope?: 'filtered' | 'all'): Promise<void>;
  cancelExport(containerId: string): void;

  getEditableFields(containerId: string): string[];

  getPagination(containerId: string): GridPaginationConfig | undefined;

  /** Resolved virtual-scroll config, or undefined when the target scrolls by pages. */
  getVirtualScroll(containerId: string): GridVirtualScrollConfig | undefined;

  /** Resolved row cap for a target (`'auto'` turned into a number), or undefined for no cap. */
  getDataLimit(containerId: string): number | undefined;

  /** Set when a load was capped: how many rows are shown, and the true total if it is known. */
  _dataLimited: Map<string, {shown: number; total: number | null}>;

  /**
   * Rows for the half-open range [start, end) of the current filtered result.
   * Returns synchronously from the block cache; blocks that are missing come back as `undefined`
   * holes and are fetched in the background, which re-renders the grid when they land.
   */
  getRowsInRange(containerId: string, start: number, end: number): (T | undefined)[];

  toggleExcelViewMode(container: HTMLElement): void;

  resetColumnWidths(container: HTMLElement): void;

  showColumnSelector(allFields: string[], container: HTMLElement): void;

  showHiddenColumnSelector(container: HTMLElement): void;

  checkHasChanges(): boolean;

  reset(container: HTMLElement): void;

  resetSort(container: HTMLElement): void;
  /** Sorts by one column (null clears it), keeping a query's `order by` clause in step. */
  applySort(container: HTMLElement, sort: {field: string; direction: 'asc' | 'desc'} | null): void;

  setFilter(text: string, container?: HTMLElement): void;

  applyWasmState(containerId: string): void;

  applyWasmFilter(containerId: string): Promise<void>;

  invalidateSortCache(containerId?: string): void;

  fetchServerPage(containerId: string): Promise<void>;

  currentPage: Map<string, number>;

  getCurrentPage(containerId: string): number;

  getTotalPages(containerId: string): number;

  getFilteredTotal(containerId: string): number;

  setCurrentPage(containerId: string, page: number, container: HTMLElement): void;

  getGridTitle(containerId: string): string | undefined;

  subscribe(callback: () => void): () => void;

  notify(): void;

  destroy(): void;
}

export interface GridOptions<T = Record<string, unknown>> {
  targets: (string | GridTargetConfig)[];
  data?: T[];
  dataUrl?: string;
  columns?: GridColumn[];
  columnI18n?: ColumnI18n;
  mobileColumns?: GridMobileColumnsConfig[];
  editableCols?: EditableColConfig[];
  rowKey?: GridRowKeyConfig[];
  rowActions?: GridRowActionsConfig[];
  toolbar?: GridToolbarConfig[];
  colors?: GridColorConfig[];
  links?: GridLinkConfig[];
  checkbox?: GridCheckboxConfig[];
  pagination?: GridPaginationConfig | GridPaginationConfig[];
  virtualScroll?: GridVirtualScrollConfig | GridVirtualScrollConfig[];
  dataLimit?: GridDataLimitConfig | GridDataLimitConfig[];
  serverFetcher?: (params: ServerFetchParams) => Promise<ServerFetchResult>;
  /**
   * `cache` mode for the fetch that loads a target's data from a URL.
   * Defaults to 'no-store' (always hit the network). Set to 'default' to let the browser
   * cache the response — worth it for large datasets that rarely change, since a reload
   * then costs a revalidation instead of a full re-download.
   */
  dataCache?: RequestCache;
  onDataChange?: (data: Record<string, unknown>[], originalData: Record<string, unknown>[]) => void;
  onCellClick?: (rowData: Record<string, unknown>, field: string) => void;
}

/** The public shape of a grid instance: IEverygrid without its `_`-prefixed internals. */
export type EverygridPublic<T extends Record<string, unknown>> = Omit<IEverygrid<T>, `_${string}`>;
