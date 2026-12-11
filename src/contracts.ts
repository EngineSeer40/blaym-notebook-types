/**
 * Blaym for Jupyter contracts. This file is the single source: the JSON Schema
 * bundle and the Python models are generated from it (never edited by hand).
 *
 * Ordering: every event has one `tick`, a dense running order (1, 2, 3, ...)
 * for the whole notebook history, given by Blaym's service. A position is
 * `(branchId, tick)`. Clock time (`wallTimeMs`) is only a label.
 */
export const SCHEMA_VERSION = 2;

// ---------------------------------------------------------------------------
// Shared building blocks
// ---------------------------------------------------------------------------

export type CellType = 'code' | 'markdown' | 'raw';

/**
 * Who made a change, as far as Blaym can tell. How sure it is, is in
 * `authorConfidence`; with `unknown` there is nothing to be sure about.
 */
export type AuthorHint = 'person' | 'ai' | 'outside' | 'blaym' | 'unknown';

/**
 * How sure Blaym is about `authorHint`. `known` when the editor or tool gives
 * a signal (for example an AI action announcement, or an agent edit matched to
 * its saved chat turn); `guess` when inferred (for example by timing). Leave
 * it out with `authorHint: 'unknown'`. The UI says when it is a guess.
 */
export type AuthorConfidence = 'known' | 'guess';

/** Which editor recorded an event. */
export type Editor = 'jupyterlab' | 'notebook7' | 'vscode' | 'unknown';

/** Where an event came from in the notebook, run, or chat. */
export interface EventLinks {
  runId?: string;
  cellId?: string;
  /**
   * @asType integer
   * @minimum 1
   */
  cellRevision?: number;
  chatTurnId?: string;
}

/** Which recorder could not see something (ADR 0005). */
export type GapSource = 'browser' | 'kernel' | 'chat' | 'files' | 'service';

/**
 * Why a recorder could not see (ADR 0005). `switched_off`: the user turned
 * recording off for the notebook (an edge, not an outage).
 */
export type GapReason =
  | 'no_client'
  | 'kernel_restart'
  | 'server_unavailable'
  | 'source_closed'
  | 'switched_off'
  /** The file's state when it was bound to a history, written with a snapshot. */
  | 'rebound'
  | 'unknown';

/**
 * `crash` only where the editor reports it; in Jupyter a crash looks like a
 * restart and stays `unknown`.
 */
export type RestartReason = 'requested' | 'crash' | 'unknown';

export type ChatSenderKind = 'person' | 'agent';

/**
 * What was done to a cell: `added` a cell, `edited` its code, `ran` it,
 * `removed` it. An `author_noted` event never carries `edited` (edits are
 * marked by content); chat tool calls may.
 */
export type CellAction = 'added' | 'edited' | 'ran' | 'removed';

export type KernelStatus = 'unknown' | 'running';

export type RunFinishStatus = 'ok' | 'error' | 'interrupted';

/** `unfinished`: the run never reported a finish (for example a kernel restart). */
export type RunStatus = RunFinishStatus | 'running' | 'unfinished';

export type OutputType =
  | 'stream'
  | 'display_data'
  | 'execute_result'
  | 'error';

/**
 * One output item: a preview and a content hash, never the full bytes.
 * @additionalProperties false
 */
export interface OutputItem {
  outputType: OutputType;
  mimeTypes: string[];
  /** Hash of the full content (large content lives beside the history). */
  contentHash: string;
  /** Inline preview, possibly shortened. */
  preview: string;
  truncated: boolean;
  /**
   * @asType integer
   * @minimum 0
   */
  sizeBytes: number;
  /** Search text; filled by the recorder (S5), empty until then. */
  searchText?: string;
}

/**
 * The outputs one run produced for a cell.
 * @additionalProperties false
 */
export interface RunOutputs {
  /**
   * For outputs that arrived with an inserted cell and no run, `pasted:<eventId>`
   * (the `cell_inserted` event's id), made by the rebuilder, never by a recorder.
   * For outputs that arrived in a `notebook_snapshot` (the editor's statement of
   * the whole notebook), `snapshot:<eventId>` (the snapshot event's id), made
   * by the recorder.
   */
  runId: string;
  items: OutputItem[];
  /**
   * Set by `outputs_cleared` with `wait: true`; the next `output_added` for the
   * run replaces `items` and clears the flag (Jupyter's "clear and wait").
   */
  clearPending?: boolean;
}

/**
 * A cell as it is in a snapshot and in the rebuilt state. `outputs` are grouped
 * by the run that produced them. A re-run replaces the cell's earlier finished
 * groups; only groups of runs still in progress are kept beside the new one.
 * @additionalProperties false
 */
export interface NotebookCell {
  cellId: string;
  cellType: CellType;
  code: string;
  /**
   * @asType integer
   * @minimum 1
   */
  revision: number;
  metadata: Record<string, unknown>;
  outputs: RunOutputs[];
  /**
   * @asType integer
   * @minimum 1
   */
  runCount?: number;
}

/**
 * Fields every event has.
 * @additionalProperties false
 */
export interface EventBase {
  schemaVersion: 2;
  /** @format uuid */
  eventId: string;
  /** The notebook's history. */
  explorationId: string;
  /** Made by Blaym's service, never by a browser. */
  branchId: string;
  /**
   * Dense running order for the whole history, from the writer.
   * @asType integer
   * @minimum 1
   */
  tick: number;
  /**
   * Clock time in milliseconds; a label only, never used for order.
   * @asType integer
   * @minimum 0
   */
  wallTimeMs: number;
  /** "local" in the first version. */
  userId: string;
  /** "local" in the first version. */
  workspaceId: string;
  /**
   * One recorder instance (for example one browser tab, one kernel listener,
   * one chat reader). Never an editor: that is `editor`.
   */
  originId: string;
  editor?: Editor;
  authorHint?: AuthorHint;
  authorConfidence?: AuthorConfidence;
  links?: EventLinks;
}

/**
 * The generic envelope: any event, with the type and payload left open.
 * Use it to check the envelope before looking at the payload.
 * @additionalProperties false
 */
export interface BlaymEventEnvelope extends EventBase {
  type: string;
  payload: Record<string, unknown>;
}

// ---------------------------------------------------------------------------
// Payloads
// ---------------------------------------------------------------------------

/**
 * The whole notebook. Also the shape of an outside change.
 * @additionalProperties false
 */
export interface NotebookSnapshotPayload {
  path: string;
  notebookMetadata: Record<string, unknown>;
  kernelName: string;
  language: string;
  cells: NotebookCell[];
}

/** @additionalProperties false */
export interface CellInsertedPayload {
  cellId: string;
  /**
   * @asType integer
   * @minimum 0
   */
  index: number;
  cellType: CellType;
  code: string;
  /**
   * Always 1 for a new cell.
   * @asType integer
   * @minimum 1
   */
  revision: number;
  metadata?: Record<string, unknown>;
  /**
   * For cells that arrive with outputs and no run (a paste, or an AI tool
   * inserting a cell with outputs). Shown as the cell's outputs, linked to no
   * run: the rebuilder groups them under `pasted:<eventId>` (see `RunOutputs.runId`).
   */
  outputs?: OutputItem[];
}

/** @additionalProperties false */
export interface CellDeletedPayload {
  cellId: string;
}

/** @additionalProperties false */
export interface CellMovedPayload {
  cellId: string;
  /**
   * @asType integer
   * @minimum 0
   */
  fromIndex: number;
  /**
   * @asType integer
   * @minimum 0
   */
  toIndex: number;
}

/** @additionalProperties false */
export interface CellTypeChangedPayload {
  cellId: string;
  cellType: CellType;
}

/**
 * The user cleared a cell's output in the editor (a snapshot cannot say this). The cell loses
 * its output groups, except those of runs that are still running.
 *
 * @additionalProperties false
 */
export interface CellOutputsClearedPayload {
  cellId: string;
}

/** @additionalProperties false */
export interface CellSourceChangedPayload {
  cellId: string;
  /**
   * Exactly the previous revision + 1.
   * @asType integer
   * @minimum 1
   */
  revision: number;
  /** The cell's whole new code, not a patch. */
  code: string;
}

/** @additionalProperties false */
export interface CellMetadataChangedPayload {
  cellId: string;
  /** The cell's whole new (allowed) metadata. */
  metadata: Record<string, unknown>;
}

/** @additionalProperties false */
export interface NotebookMetadataChangedPayload {
  /** The notebook's whole new (allowed) metadata. */
  metadata: Record<string, unknown>;
}

/** @additionalProperties false */
export interface RunStartedPayload {
  runId: string;
  cellId: string;
  /**
   * The revision of the code that was sent to the kernel.
   * @asType integer
   * @minimum 1
   */
  cellRevision: number;
  /**
   * @asType integer
   * @minimum 1
   */
  runCount: number;
  /**
   * How the run was linked to its code: `exact` when the code sent to the kernel
   * was matched, `by_time` when the editor's code at the moment the run started
   * was taken. Absent means `exact`.
   */
  codeLink?: 'exact' | 'by_time';
}

/** @additionalProperties false */
export interface RunFinishedPayload {
  runId: string;
  status: RunFinishStatus;
}

/** @additionalProperties false */
export interface OutputAddedPayload {
  runId: string;
  cellId: string;
  /**
   * @asType integer
   * @minimum 0
   */
  outputIndex: number;
  item: OutputItem;
}

/** @additionalProperties false */
export interface OutputReplacedPayload {
  runId: string;
  cellId: string;
  /**
   * @asType integer
   * @minimum 0
   */
  outputIndex: number;
  item: OutputItem;
}

/** @additionalProperties false */
export interface OutputsClearedPayload {
  runId: string;
  cellId: string;
  /** "Clear and wait": the clear takes effect when the next output arrives. */
  wait: boolean;
}

/** @additionalProperties false */
export interface KernelStartedPayload {
  kernelId: string;
  kernelName: string;
  language: string;
}

/** @additionalProperties false */
export interface KernelRestartedPayload {
  kernelId: string;
  reason: RestartReason;
}

/** @additionalProperties false */
export interface NotebookRenamedPayload {
  oldPath: string;
  newPath: string;
}

/** @additionalProperties false */
export interface NotebookCopiedPayload {
  oldPath: string;
  newPath: string;
  /** A copy starts a new history. */
  newExplorationId: string;
}

/** The status at the last read; `in_progress` only when a call was left unfinished. */
export type ChatToolCallStatus = 'in_progress' | 'completed' | 'failed';

/**
 * One tool call an agent made inside a chat message. Filled by the chat
 * reader of each editor; no tool or product names. `code` and `output` go
 * through secret hiding and the size limit like any chat text.
 * @additionalProperties false
 */
export interface ChatToolCall {
  /** Unique within its message. */
  toolCallId: string;
  title: string;
  status: ChatToolCallStatus;
  /** What the call did to the notebook; `other` for anything else. */
  action: CellAction | 'other';
  /** The cell (Blaym id), translated by the reader. */
  cellId?: string;
  /** The cell code the call wrote or ran. */
  code?: string;
  /** The call's result as text. */
  output?: string;
}

/** @additionalProperties false */
export interface ChatMessageAddedPayload {
  /** The chat reader, for example `jupyter-ai` or `vscode-copilot`. */
  chatSource: string;
  /** The message's id in its source; unique within its `chatSource`. */
  messageId: string;
  /** The person's id, or the agent persona id. */
  sender: string;
  senderKind: ChatSenderKind;
  body: string;
  /**
   * Time from the chat, in milliseconds.
   * @asType integer
   * @minimum 0
   */
  chatTimeMs: number;
  agentSessionId?: string;
  /**
   * The conversation's own id in its `chatSource`, stable when its file is
   * moved or renamed.
   */
  conversationId?: string;
  /** The tool calls the message made. */
  toolCalls?: ChatToolCall[];
}

/** @additionalProperties false */
export interface ChatMessageUpdatedPayload {
  chatSource: string;
  messageId: string;
  /** The message's whole new body (a streamed reply growing). */
  body: string;
  /** The message's whole current list, replacing the old one. */
  toolCalls?: ChatToolCall[];
}

/**
 * The envelope `branchId` is the NEW branch: this is the first event of that
 * branch. Its line is the parent's events up to `parentTick`, then its own.
 * @additionalProperties false
 */
export interface BranchPointCreatedPayload {
  parentBranchId: string;
  /**
   * The last parent event the branch includes (at least 1: the first event is
   * always a snapshot).
   * @asType integer
   * @minimum 1
   */
  parentTick: number;
  name: string;
}

/** @additionalProperties false */
export interface RecordingGapStartedPayload {
  gapId: string;
  source: GapSource;
  reason: GapReason;
}

/** @additionalProperties false */
export interface RecordingGapEndedPayload {
  gapId: string;
}

/**
 * Who did something to a cell, noted by the editor when it sees the action
 * (usually the AI). The author is in the envelope (`authorHint`,
 * `authorConfidence`). It changes no notebook state: Blaym's service pairs
 * the note with its target (a run, an added cell, a removal) when it reads
 * the history, and the note's author replaces the target's `unknown`.
 * @additionalProperties false
 */
export interface AuthorNotedPayload {
  action: CellAction;
  /**
   * The cell (Blaym id). For `ran`, the cell whose run was started; for
   * `removed`, the cell removed. Absent for `added` when the editor cannot
   * know the new cell's id.
   */
  cellId?: string;
  /** For `added`: the new cell's content, used to find the added cell only when `cellId` is absent. */
  code?: string;
}

// ---------------------------------------------------------------------------
// Events: the envelope fields, a literal `type`, and the typed payload
// ---------------------------------------------------------------------------

/** @additionalProperties false */
export interface NotebookSnapshot extends EventBase {
  type: 'notebook_snapshot';
  payload: NotebookSnapshotPayload;
}

/** @additionalProperties false */
export interface CellInserted extends EventBase {
  type: 'cell_inserted';
  payload: CellInsertedPayload;
}

/** @additionalProperties false */
export interface CellDeleted extends EventBase {
  type: 'cell_deleted';
  payload: CellDeletedPayload;
}

/** @additionalProperties false */
export interface CellMoved extends EventBase {
  type: 'cell_moved';
  payload: CellMovedPayload;
}

/** @additionalProperties false */
export interface CellTypeChanged extends EventBase {
  type: 'cell_type_changed';
  payload: CellTypeChangedPayload;
}

/** @additionalProperties false */
export interface CellOutputsCleared extends EventBase {
  type: 'cell_outputs_cleared';
  payload: CellOutputsClearedPayload;
}

/** @additionalProperties false */
export interface CellSourceChanged extends EventBase {
  type: 'cell_source_changed';
  payload: CellSourceChangedPayload;
}

/** @additionalProperties false */
export interface CellMetadataChanged extends EventBase {
  type: 'cell_metadata_changed';
  payload: CellMetadataChangedPayload;
}

/** @additionalProperties false */
export interface NotebookMetadataChanged extends EventBase {
  type: 'notebook_metadata_changed';
  payload: NotebookMetadataChangedPayload;
}

/** @additionalProperties false */
export interface RunStarted extends EventBase {
  type: 'run_started';
  payload: RunStartedPayload;
}

/** @additionalProperties false */
export interface RunFinished extends EventBase {
  type: 'run_finished';
  payload: RunFinishedPayload;
}

/** @additionalProperties false */
export interface OutputAdded extends EventBase {
  type: 'output_added';
  payload: OutputAddedPayload;
}

/** @additionalProperties false */
export interface OutputReplaced extends EventBase {
  type: 'output_replaced';
  payload: OutputReplacedPayload;
}

/** @additionalProperties false */
export interface OutputsCleared extends EventBase {
  type: 'outputs_cleared';
  payload: OutputsClearedPayload;
}

/** @additionalProperties false */
export interface KernelStarted extends EventBase {
  type: 'kernel_started';
  payload: KernelStartedPayload;
}

/** @additionalProperties false */
export interface KernelRestarted extends EventBase {
  type: 'kernel_restarted';
  payload: KernelRestartedPayload;
}

/** @additionalProperties false */
export interface NotebookRenamed extends EventBase {
  type: 'notebook_renamed';
  payload: NotebookRenamedPayload;
}

/** @additionalProperties false */
export interface NotebookCopied extends EventBase {
  type: 'notebook_copied';
  payload: NotebookCopiedPayload;
}

/**
 * The notebook as found in the file. The rebuilder replaces the notebook with
 * it. `authorHint` is always `outside`. The UI may still call it "changed
 * outside Jupyter" in JupyterLab.
 * @additionalProperties false
 */
export interface ChangedOutsideEditor extends EventBase {
  type: 'changed_outside_editor';
  authorHint: 'outside';
  payload: NotebookSnapshotPayload;
}

/** @additionalProperties false */
export interface ChatMessageAdded extends EventBase {
  type: 'chat_message_added';
  payload: ChatMessageAddedPayload;
}

/** @additionalProperties false */
export interface ChatMessageUpdated extends EventBase {
  type: 'chat_message_updated';
  payload: ChatMessageUpdatedPayload;
}

/**
 * A note of who ran, added or removed a cell. Filled by the editor's recorder;
 * the rebuilder and search ignore it.
 * @additionalProperties false
 */
export interface AuthorNoted extends EventBase {
  type: 'author_noted';
  payload: AuthorNotedPayload;
}

/** @additionalProperties false */
export interface BranchPointCreated extends EventBase {
  type: 'branch_point_created';
  payload: BranchPointCreatedPayload;
}

/** @additionalProperties false */
export interface RecordingGapStarted extends EventBase {
  type: 'recording_gap_started';
  payload: RecordingGapStartedPayload;
}

/** @additionalProperties false */
export interface RecordingGapEnded extends EventBase {
  type: 'recording_gap_ended';
  payload: RecordingGapEndedPayload;
}

/** Every event Blaym records, told apart by `type`. */
export type BlaymEvent =
  | NotebookSnapshot
  | CellInserted
  | CellDeleted
  | CellMoved
  | CellTypeChanged
  | CellOutputsCleared
  | CellSourceChanged
  | CellMetadataChanged
  | NotebookMetadataChanged
  | RunStarted
  | RunFinished
  | OutputAdded
  | OutputReplaced
  | OutputsCleared
  | KernelStarted
  | KernelRestarted
  | NotebookRenamed
  | NotebookCopied
  | ChangedOutsideEditor
  | ChatMessageAdded
  | ChatMessageUpdated
  | AuthorNoted
  | BranchPointCreated
  | RecordingGapStarted
  | RecordingGapEnded;

/**
 * An event as a recorder sends it: any `BlaymEvent` without `tick` and
 * `branchId`, which Blaym's service gives (plan D14). `eventId` stays: the
 * recorder makes it and the service uses it to drop duplicates.
 */
type FromRecorder<E> = Omit<E, 'tick' | 'branchId'>;

export type RecorderEvent =
  | FromRecorder<NotebookSnapshot>
  | FromRecorder<CellInserted>
  | FromRecorder<CellDeleted>
  | FromRecorder<CellMoved>
  | FromRecorder<CellTypeChanged>
  | FromRecorder<CellOutputsCleared>
  | FromRecorder<CellSourceChanged>
  | FromRecorder<CellMetadataChanged>
  | FromRecorder<NotebookMetadataChanged>
  | FromRecorder<RunStarted>
  | FromRecorder<RunFinished>
  | FromRecorder<OutputAdded>
  | FromRecorder<OutputReplaced>
  | FromRecorder<OutputsCleared>
  | FromRecorder<KernelStarted>
  | FromRecorder<KernelRestarted>
  | FromRecorder<NotebookRenamed>
  | FromRecorder<NotebookCopied>
  | FromRecorder<ChangedOutsideEditor>
  | FromRecorder<ChatMessageAdded>
  | FromRecorder<ChatMessageUpdated>
  | FromRecorder<AuthorNoted>
  | FromRecorder<BranchPointCreated>
  | FromRecorder<RecordingGapStarted>
  | FromRecorder<RecordingGapEnded>;

// ---------------------------------------------------------------------------
// Rebuilt state: what the notebook, outputs and chat looked like at a position
// ---------------------------------------------------------------------------

/** @additionalProperties false */
export interface StatePosition {
  branchId: string;
  /**
   * The tick that was asked for (where the user is looking). It may fall between events.
   * @asType integer
   * @minimum 1
   */
  tick: number;
  /**
   * The tick of the last event on the line at or before `tick`; the content reflects this event.
   * @asType integer
   * @minimum 1
   */
  lastEventTick: number;
  /**
   * Which event this is along the branch's line (1 to n), counted up to `lastEventTick`; worked out, not stored.
   * @asType integer
   * @minimum 1
   */
  branchCount: number;
}

/** @additionalProperties false */
export interface RunState {
  runId: string;
  cellId: string;
  /**
   * The revision that was sent, even if the cell was edited during the run.
   * @asType integer
   * @minimum 1
   */
  cellRevision: number;
  /**
   * @asType integer
   * @minimum 1
   */
  runCount: number;
  /**
   * How the run was linked to its code: `exact` when the code sent to the kernel
   * was matched, `by_time` when the editor's code at the moment the run started
   * was taken. Absent means `exact`.
   */
  codeLink?: 'exact' | 'by_time';
  status: RunStatus;
  /**
   * @asType integer
   * @minimum 1
   */
  startedTick: number;
  /**
   * Tick of the finish, or of the restart that left it unfinished.
   * @asType integer
   * @minimum 1
   */
  endedTick?: number;
}

/** @additionalProperties false */
export interface ChatMessageState {
  chatSource: string;
  messageId: string;
  sender: string;
  senderKind: ChatSenderKind;
  /** The latest body. */
  body: string;
  /**
   * @asType integer
   * @minimum 0
   */
  chatTimeMs: number;
  agentSessionId?: string;
  /** See `ChatMessageAddedPayload.conversationId`. */
  conversationId?: string;
  /** The latest list of tool calls. */
  toolCalls?: ChatToolCall[];
  /**
   * Tick of the event that added it.
   * @asType integer
   * @minimum 1
   */
  addedTick: number;
}

/** @additionalProperties false */
export interface KernelRestartMarker {
  kernelId: string;
  reason: RestartReason;
  /**
   * @asType integer
   * @minimum 1
   */
  tick: number;
}

/** @additionalProperties false */
export interface KernelState {
  status: KernelStatus;
  kernelId?: string;
  kernelName: string;
  language: string;
  lastRestart?: KernelRestartMarker;
}

/** @additionalProperties false */
export interface GapState {
  gapId: string;
  source: GapSource;
  reason: GapReason;
  /**
   * @asType integer
   * @minimum 1
   */
  startedTick: number;
  /**
   * Absent while the gap is open.
   * @asType integer
   * @minimum 1
   */
  endedTick?: number;
}

/** @additionalProperties false */
export interface OutsideChangeMarker {
  /**
   * @asType integer
   * @minimum 1
   */
  tick: number;
}

/** @additionalProperties false */
export interface NotebookState {
  path: string;
  metadata: Record<string, unknown>;
  cells: NotebookCell[];
}

/**
 * The full state at a position. Nothing in it depends on how it was computed.
 * @additionalProperties false
 */
export interface RebuiltState {
  schemaVersion: 2;
  position: StatePosition;
  notebook: NotebookState;
  runs: RunState[];
  chat: ChatMessageState[];
  kernel: KernelState;
  gaps: GapState[];
  /**
   * Output groups of runs whose cell no longer exists, shown in review as
   * "output from a deleted cell". A run's output events address the run, so
   * output that arrives after its cell was deleted is kept here, not dropped.
   */
  detachedOutputs: RunOutputs[];
  lastOutsideChange?: OutsideChangeMarker;
}

// ---------------------------------------------------------------------------
// Rebuild result: a state, or a typed error. Never a guess.
// ---------------------------------------------------------------------------

/** @additionalProperties false */
export interface RebuildOk {
  status: 'ok';
  state: RebuiltState;
}

/** @additionalProperties false */
export interface RebuildMissingEvents {
  status: 'missing_events';
  /**
   * @asType integer
   * @minimum 1
   */
  firstMissingTick: number;
}

/** @additionalProperties false */
export interface RebuildConflict {
  status: 'conflict';
  eventId: string;
  /** The event as first stored. */
  first: BlaymEvent;
  /** The event with the same id but different content. */
  second: BlaymEvent;
}

/** @additionalProperties false */
export interface RebuildInvalidRevision {
  status: 'invalid_revision';
  eventId: string;
  cellId: string;
  /**
   * @asType integer
   * @minimum 1
   */
  expectedRevision: number;
  /**
   * @asType integer
   * @minimum 1
   */
  actualRevision: number;
}

/** @additionalProperties false */
export interface RebuildUnknownCell {
  status: 'unknown_cell';
  eventId: string;
  cellId: string;
}

/** @additionalProperties false */
export interface RebuildUnknownBranch {
  status: 'unknown_branch';
  branchId: string;
}

/** @additionalProperties false */
export interface RebuildLineageLoop {
  status: 'lineage_loop';
  /** The branches that form the loop. */
  branchIds: string[];
}

/** Why an event cannot apply to the history built so far. */
export type InvalidEventReason =
  | 'first_event_not_snapshot'
  | 'tick_clash'
  | 'duplicate_id'
  | 'unknown_run'
  | 'run_not_running'
  | 'unknown_message'
  | 'unknown_gap'
  | 'gap_already_ended'
  | 'no_output_at_index'
  | 'index_out_of_range'
  | 'position_mismatch'
  | 'invalid_branch_point'
  | 'run_cell_mismatch';

/** @additionalProperties false */
export interface RebuildInvalidEvent {
  status: 'invalid_event';
  eventId: string;
  /**
   * @asType integer
   * @minimum 1
   */
  tick: number;
  reason: InvalidEventReason;
  /** A short plain-language explanation. */
  detail: string;
}

export type RebuildResult =
  | RebuildOk
  | RebuildMissingEvents
  | RebuildConflict
  | RebuildInvalidRevision
  | RebuildUnknownCell
  | RebuildUnknownBranch
  | RebuildLineageLoop
  | RebuildInvalidEvent;

// ---------------------------------------------------------------------------
// History outline: the shape of a history, with no notebook content
// ---------------------------------------------------------------------------

/**
 * A run on one branch, from the tick it started to the tick it finished.
 * @additionalProperties false
 */
export interface OutlineRunSpan {
  runId: string;
  /**
   * @asType integer
   * @minimum 1
   */
  startedTick: number;
  /**
   * Absent while the run is still open on this branch's line. Otherwise the first
   * tick on this branch's line that closes the run (its finish, or a kernel
   * restart). It is not before `startedTick`.
   * @asType integer
   * @minimum 1
   */
  endedTick?: number;
}

/**
 * One branch in the outline. The root branch has no parent; every other
 * branch names its parent and the parent's last tick that it includes.
 * @additionalProperties false
 */
export interface OutlineBranch {
  branchId: string;
  name: string;
  parentBranchId?: string;
  /**
   * The parent's last tick included in this branch. Absent only for the root.
   * @asType integer
   * @minimum 1
   */
  parentTick?: number;
  /**
   * Ticks of this branch's own events, sorted from lowest to highest, none twice.
   * @uniqueItems true
   */
  ownTicks: Tick[];
  /**
   * The runs that matter on this branch's own part of its line: runs started on
   * its own events, plus runs started on an ancestor that were still open at this
   * branch's branch point (their `startedTick` lies on the parent's part of the
   * line). Runs that closed before the branch point are not listed; for a moment
   * at or before the branch point, the spans of the ancestor that owns that tick
   * apply. This lets a branch only be started from a settled moment.
   */
  runSpans: OutlineRunSpan[];
}

/**
 * A positive whole number: the running order of one event.
 * @asType integer
 * @minimum 1
 */
export type Tick = number;

/**
 * The shape of a notebook's history: its branches, which tick belongs to
 * which branch, and where runs started and finished. It is derived from the
 * recorded events and can always be rebuilt from them. It holds no notebook
 * content, so it is small enough to send whole.
 * @additionalProperties false
 */
export interface HistoryOutline {
  schemaVersion: 2;
  explorationId: string;
  rootBranchId: string;
  /**
   * The highest stored tick that has no missing tick below it.
   * @asType integer
   * @minimum 1
   */
  highestTick: number;
  branches: OutlineBranch[];
  /** The branch recording goes to now. Absent from an older service: the viewer then starts on the root branch. */
  activeBranchId?: string;
}

/**
 * Sent when new history is stored. It only says what is new; the receiver
 * asks for whatever it is missing.
 * @additionalProperties false
 */
export interface HistoryAdvanced {
  explorationId: string;
  /** The branch that received the new event. */
  branchId: string;
  /**
   * The new highest stored tick.
   * @asType integer
   * @minimum 1
   */
  tick: number;
  /** Present when the new event created a branch. Its entry already carries the spans it inherits. */
  newBranch?: OutlineBranch;
  /**
   * Present when the new event started a run: the id of the run whose span
   * starts at this tick on `branchId`.
   */
  runStarted?: string;
  /**
   * Present when the new event closed runs: the ids of the runs whose span on
   * `branchId`'s line ends at this tick. A finished run closes one; a kernel
   * restart closes every run still open on that line, so it may list several.
   * Only runs listed in that branch's `runSpans` are meant.
   */
  runsEnded?: string[];
}

// ---------------------------------------------------------------------------
// Service API (S4): requests and answers of Blaym's service. Plain data only;
// the transport (in-process now, HTTP later) is not part of the contract.
// ---------------------------------------------------------------------------

/** The version of the service API itself (separate from `schemaVersion`). */
export type ApiVersion = 1;

/** Why the service refused one event. */
export type IngestRefusalReason =
  | 'unauthorized'
  | 'unsupported_schema_version'
  | 'unknown_branch'
  | 'not_active_recorder'
  | 'invalid_event'
  | 'conflict'
  | 'missing_blob'
  | 'bad_first_event';

/**
 * Events from a recorder. They go to the active branch unless
 * `targetBranchId` names another existing branch (a change made just before a
 * branch switch and delivered just after).
 * @additionalProperties false
 */
export interface IngestRequest {
  explorationId: string;
  targetBranchId?: string;
  /** The editor sending the events; the claimant of the one-recorder lease. */
  editor: Editor;
  /** The recorder instance sending the events (for example one browser tab). */
  instanceId: string;
  events: RecorderEvent[];
}

/**
 * The event is stored. `duplicate` is true when the same event (same id and
 * content) was already stored; the existing record is returned.
 * @additionalProperties false
 */
export interface IngestAccepted {
  status: 'accepted';
  eventId: string;
  branchId: string;
  /**
   * @asType integer
   * @minimum 1
   */
  tick: number;
  duplicate: boolean;
}

/**
 * The event is not stored. `rebuild` carries the rebuilder's own answer when
 * the reason is `invalid_event`.
 * @additionalProperties false
 */
export interface IngestRefused {
  status: 'refused';
  eventId: string;
  reason: IngestRefusalReason;
  /** A short plain-language explanation. */
  detail: string;
  rebuild?: RebuildResult;
}

export type IngestOutcome = IngestAccepted | IngestRefused;

/**
 * One outcome per event of the request, in the same order.
 * @additionalProperties false
 */
export interface IngestResponse {
  apiVersion: ApiVersion;
  outcomes: IngestOutcome[];
}

/**
 * Start a branch at a moment of an existing branch.
 * @additionalProperties false
 */
export interface CreateBranchRequest {
  explorationId: string;
  fromBranchId: string;
  /**
   * @asType integer
   * @minimum 1
   */
  fromTick: number;
  name: string;
}

export type CreateBranchRefusalReason =
  | 'unknown_moment'
  | 'moment_not_rebuildable'
  | 'unsettled_moment'
  | 'not_on_line'
  | 'unauthorized';

/** @additionalProperties false */
export interface CreateBranchOk {
  status: 'ok';
  branch: OutlineBranch;
}

/** @additionalProperties false */
export interface CreateBranchRefused {
  status: 'refused';
  reason: CreateBranchRefusalReason;
  /** A short plain-language explanation. */
  detail: string;
}

export type CreateBranchResponse = CreateBranchOk | CreateBranchRefused;

/** @additionalProperties false */
export interface SetActiveBranchRequest {
  explorationId: string;
  branchId: string;
}

export type SetActiveBranchRefusalReason = 'unknown_branch' | 'unauthorized';

/** @additionalProperties false */
export interface SetActiveBranchOk {
  status: 'ok';
  branchId: string;
}

/** @additionalProperties false */
export interface SetActiveBranchRefused {
  status: 'refused';
  reason: SetActiveBranchRefusalReason;
  /** A short plain-language explanation. */
  detail: string;
}

export type SetActiveBranchResponse = SetActiveBranchOk | SetActiveBranchRefused;

/**
 * Open the packaged demo. The service copies the packaged demo notebook and its CSV into
 * `blaym-demo/` in the Jupyter root, writes the packaged history into the user's store as a new
 * history, and links it to the copied notebook. Opening twice is safe: the second call finds the
 * demo already there and answers `created: false` with the same path and notebook id.
 * @additionalProperties false
 */
export interface OpenDemoRequest {}

export type OpenDemoRefusalReason = 'folder_not_empty' | 'import_failed' | 'not_supported_here';

/** @additionalProperties false */
export interface OpenDemoOpened {
  status: 'opened';
  /** The demo notebook's path, relative to the Jupyter root. */
  path: string;
  notebookId: string;
  /** False when the demo was already in place and nothing was copied or written. */
  created: boolean;
}

/** @additionalProperties false */
export interface OpenDemoRefused {
  status: 'refused';
  /** `not_supported_here`: the editor cannot hold the demo files (for example VS Code for now). */
  reason: OpenDemoRefusalReason;
}

export type OpenDemoResponse = OpenDemoOpened | OpenDemoRefused;

/**
 * List existing histories that could hold this notebook, ranked by shared cells. The asking
 * notebook's own history is left out.
 * @additionalProperties false
 */
export interface ListHistoryCandidatesRequest {
  notebookId: string;
  /** Also histories sharing no cell with the file, for the search. */
  includeAll?: boolean;
}

/** @additionalProperties false */
export interface HistoryCandidate {
  notebookId: string;
  /** The last path the history was recorded at, if known. */
  lastPath: string | null;
  /** Whether a file exists at that path. */
  exists: boolean;
  /** Another existing file holds this history, so binding makes a duplicate. */
  held: boolean;
  lastActiveMs: number | null;
  /**
   * @asType integer
   * @minimum 0
   */
  eventCount: number;
  /**
   * The smaller of the two shares of cells in common, 0 to 1.
   * @minimum 0
   * @maximum 1
   */
  sharedCells: number;
}

/** @additionalProperties false */
export interface ListHistoryCandidatesResponse {
  apiVersion: ApiVersion;
  /** Ranked by `sharedCells`. */
  candidates: HistoryCandidate[];
}

/**
 * Bind this file to an existing history (`bind`), or to a copy of it (`duplicate`).
 * @additionalProperties false
 */
export interface BindHistoryRequest {
  notebookId: string;
  instanceId: string;
  historyId: string;
  mode: 'bind' | 'duplicate';
}

/** @additionalProperties false */
export interface BindHistoryBound {
  status: 'bound';
  /** The history now holding this file; a new one for a duplicate. */
  notebookId: string;
  snapshotWritten: boolean;
}

/** @additionalProperties false */
export interface BindHistoryRefused {
  status: 'refused';
  /** `busy`: the source history has a run running or a gap open, so it cannot be copied now. */
  reason: 'held' | 'unknown_history' | 'not_active_recorder' | 'busy';
}

export type BindHistoryResponse = BindHistoryBound | BindHistoryRefused;

/**
 * Leave the old history and start a new one for this file.
 * @additionalProperties false
 */
export interface StartFreshRequest {
  notebookId: string;
  instanceId: string;
}

/** @additionalProperties false */
export interface StartFreshStarted {
  status: 'started';
  notebookId: string;
}

/** @additionalProperties false */
export interface StartFreshRefused {
  status: 'refused';
  reason: 'not_active_recorder';
}

export type StartFreshResponse = StartFreshStarted | StartFreshRefused;

/**
 * Write the notebook as of a moment to a file: `restore` binds the file to the history, `copy`
 * makes a plain file.
 * @additionalProperties false
 */
export interface ExportNotebookRequest {
  explorationId: string;
  branchId: string;
  /** @asType integer */
  tick: number;
  kind: 'restore' | 'copy';
  /** Relative to the editor's root. */
  path: string;
}

/** @additionalProperties false */
export interface ExportNotebookDone {
  status: 'exported';
  path: string;
  /** For a restore: the history the file is bound to. */
  notebookId?: string;
}

/** @additionalProperties false */
export interface ExportNotebookRefused {
  status: 'refused';
  reason: 'path_exists' | 'held' | 'unknown_history' | 'not_supported_here';
}

export type ExportNotebookResponse = ExportNotebookDone | ExportNotebookRefused;

/**
 * Give a branch a new name. History is not touched: the name is kept beside it, and the latest
 * name wins.
 * @additionalProperties false
 */
export interface RenameBranchRequest {
  explorationId: string;
  branchId: string;
  /** Trimmed, 1 to 80 characters. */
  name: string;
}

export type RenameBranchRefusalReason = 'unknown_branch' | 'invalid_name' | 'unauthorized';

/** @additionalProperties false */
export interface RenameBranchOk {
  status: 'ok';
  branchId: string;
  /** The name as stored (trimmed). */
  name: string;
}

/** @additionalProperties false */
export interface RenameBranchRefused {
  status: 'refused';
  reason: RenameBranchRefusalReason;
  /** A short plain-language explanation. */
  detail: string;
}

export type RenameBranchResponse = RenameBranchOk | RenameBranchRefused;

/**
 * Ask to be the one recorder of a history. Tabs of the same editor share it.
 * @additionalProperties false
 */
export interface ClaimRecorderRequest {
  explorationId: string;
  editor: Editor;
  /** One recorder instance (for example one browser tab). */
  instanceId: string;
}

/** @additionalProperties false */
export interface ClaimRecorderGranted {
  status: 'granted';
}

/** @additionalProperties false */
export interface ClaimRecorderRefused {
  status: 'refused';
  /** The editor that holds the lease now. */
  holderEditor: Editor;
  /** A short plain-language explanation. */
  detail: string;
}

export type ClaimRecorderResponse = ClaimRecorderGranted | ClaimRecorderRefused;

/**
 * What storing a blob did. `contentHash` is the hash of what was stored
 * (redacted and, if too big, shortened); `truncated` says it was shortened.
 * @additionalProperties false
 */
export interface PutBlobResponse {
  contentHash: string;
  /**
   * @asType integer
   * @minimum 0
   */
  storedBytes: number;
  /**
   * @asType integer
   * @minimum 0
   */
  originalBytes: number;
  truncated: boolean;
}

/**
 * Ask for the events after a tick on a branch's line (what a viewer missed).
 * @additionalProperties false
 */
export interface EventsSinceRequest {
  explorationId: string;
  branchId: string;
  /**
   * Events with a higher tick are returned; 0 means from the start.
   * @asType integer
   * @minimum 0
   */
  afterTick: number;
}

/**
 * The answer to the navigator's "what did I miss": the stored events after a
 * tick on a branch's line, and the outline as it is now.
 * @additionalProperties false
 */
export interface EventsSinceResponse {
  apiVersion: ApiVersion;
  events: BlaymEvent[];
  outline: HistoryOutline;
}

/**
 * What a timeline entry shows, one per stored event. `type` is a cell type
 * change; `other` is everything the bar has no mark for (metadata, renames,
 * cleared outputs).
 */
export type TimelineKind =
  | 'edit'
  | 'insert'
  | 'delete'
  | 'move'
  | 'type'
  | 'run_started'
  | 'run_ok'
  | 'run_error'
  | 'run_interrupted'
  | 'chart'
  | 'table'
  | 'text_output'
  | 'chat_prompt'
  | 'chat_reply'
  | 'kernel_start'
  | 'kernel_restart'
  | 'outside'
  | 'gap'
  | 'branch_point'
  | 'snapshot'
  | 'other';

/**
 * Ask for the timeline index of a branch's line: one entry per event, in tick
 * order, from `fromTick` to `toTick` (both inclusive; defaults: the start and
 * the end). The answer is a `TimelineIndexResponse`.
 * @additionalProperties false
 */
export interface TimelineIndexRequest {
  explorationId: string;
  branchId: string;
  /**
   * @asType integer
   * @minimum 1
   */
  fromTick?: number;
  /**
   * @asType integer
   * @minimum 1
   */
  toTick?: number;
  /**
   * At most this many entries; the default and the maximum are 5,000.
   * @asType integer
   * @minimum 1
   * @maximum 5000
   */
  limit?: number;
}

/**
 * A position in, or a count of, a notebook's cells: a whole number from 0.
 * @asType integer
 * @minimum 0
 */
export type CellPosition = number;

/**
 * The timeline index as parallel arrays (all the same length, entry i in each
 * describes one event). `cellIds` and `runIds` are null where the event touches
 * no cell or run; `confidences` is null where the event has none. When
 * `truncated`, `nextTick` is the tick of the first entry left out.
 * `cellIndexes` and `cellCounts` are optional (older answers lack them).
 * @additionalProperties false
 */
export interface TimelineIndexResponse {
  apiVersion: ApiVersion;
  ticks: Tick[];
  /** Clock time of each event (a label, not an order). */
  timesMs: number[];
  kinds: TimelineKind[];
  authors: AuthorHint[];
  confidences: (AuthorConfidence | null)[];
  cellIds: (string | null)[];
  runIds: (string | null)[];
  /**
   * Where each entry's cell sits in the notebook's cell order (counting from 0):
   * after the change for inserts, edits, moves and type changes, before it for
   * deletes. Null where the entry has no cell.
   */
  cellIndexes?: (CellPosition | null)[];
  /** How many cells the notebook had at each entry (after the change). */
  cellCounts?: CellPosition[];
  /** The chat turn each entry belongs to; null where none. Optional like `cellIndexes`. */
  chatTurnIds?: (string | null)[];
  /**
   * Per entry: on a run's finishing entry, whether the run's outputs differ (by
   * content hash, in order) from the cell's outputs just before the run. Null on
   * other entries and when unknown (a run still going). Computed by the service
   * on read, not stored. Optional like `cellIndexes`.
   */
  outputsChanged?: (boolean | null)[];
  truncated: boolean;
  /**
   * @asType integer
   * @minimum 1
   */
  nextTick?: number;
}

/**
 * Ask for the stored events on a branch's line from `fromTick` to `toTick`
 * (both inclusive). The answer is an `EventsBetweenResponse`.
 * @additionalProperties false
 */
export interface EventsBetweenRequest {
  explorationId: string;
  branchId: string;
  /**
   * @asType integer
   * @minimum 1
   */
  fromTick: number;
  /**
   * @asType integer
   * @minimum 1
   */
  toTick: number;
  /**
   * At most this many events; the default is 500 and the maximum 2,000.
   * @asType integer
   * @minimum 1
   * @maximum 2000
   */
  maxEvents?: number;
}

/**
 * The events between two moments, in tick order. When `truncated`, `nextTick`
 * is the tick of the first event left out.
 * @additionalProperties false
 */
export interface EventsBetweenResponse {
  apiVersion: ApiVersion;
  events: BlaymEvent[];
  truncated: boolean;
  /**
   * @asType integer
   * @minimum 1
   */
  nextTick?: number;
}

/** What kind of thing a search hit is. */
export type SearchHitKind =
  | 'code'
  | 'chat'
  | 'output_text'
  | 'table_columns'
  | 'chart_text';

/** @additionalProperties false */
export interface SearchRequest {
  explorationId: string;
  query: string;
  kinds?: SearchHitKind[];
  /**
   * @asType integer
   * @minimum 1
   */
  limit?: number;
}

/**
 * A past moment where the query was found.
 * @additionalProperties false
 */
export interface SearchHit {
  branchId: string;
  /**
   * @asType integer
   * @minimum 1
   */
  tick: number;
  kind: SearchHitKind;
  /** A short piece of the matching text. */
  snippet: string;
}

/** @additionalProperties false */
export interface SearchResponse {
  apiVersion: ApiVersion;
  hits: SearchHit[];
}

/**
 * Size limits and intervals. Every field is optional; a missing field uses its
 * default (in brackets).
 * @additionalProperties false
 */
export interface StoreLimits {
  /**
   * Events between kept snapshots (200).
   * @asType integer
   * @minimum 1
   */
  snapshotInterval?: number;
  /**
   * Output kept inline in the event, up to this size (16384).
   * @asType integer
   * @minimum 0
   */
  inlineOutputBytes?: number;
  /**
   * Largest output stored in full (10485760).
   * @asType integer
   * @minimum 1
   */
  maxStoredOutputBytes?: number;
  /**
   * Preview kept of a truncated output (262144).
   * @asType integer
   * @minimum 0
   */
  truncatedPreviewBytes?: number;
  /**
   * Text indexed per item (65536).
   * @asType integer
   * @minimum 1
   */
  indexedTextBytesPerItem?: number;
  /**
   * Largest chat message kept (1048576).
   * @asType integer
   * @minimum 1
   */
  chatMessageMaxBytes?: number;
  /**
   * Blob compression, gzip level (6).
   * @asType integer
   * @minimum 1
   * @maximum 9
   */
  blobGzipLevel?: number;
}

/**
 * State of the optional Go kernel wrapper on the host.
 * `on`: installed, and it will wrap kernels this server starts.
 * `off`: not installed (or not runnable).
 * `linux_only`: this platform has no wrapper build (Linux x86_64 only).
 */
export type GoKernelState = 'on' | 'off' | 'linux_only';

/**
 * What a service says about itself.
 * @additionalProperties false
 */
export interface ServiceInfo {
  apiVersion: ApiVersion;
  /** The event schema version the service accepts. */
  schemaVersion: 2;
  /** The editor package's version (PEP 440, for example `0.1.0a3`). Absent when the host does not say. */
  version?: string;
  /** State of the optional Go kernel wrapper. Absent when the host does not say. */
  goKernel?: GoKernelState;
}

/**
 * Ask for the rebuilt state at a position. The answer is a `RebuildResult`.
 * @additionalProperties false
 */
export interface StateAtRequest {
  explorationId: string;
  branchId: string;
  /**
   * @asType integer
   * @minimum 1
   */
  tick: number;
}

/**
 * Ask for the shape of a history. The answer is a `HistoryOutline`.
 * @additionalProperties false
 */
export interface OutlineRequest {
  explorationId: string;
}

/**
 * Ask for a stored blob's content. The answer is the bytes themselves, which
 * are transport-level and not a contract.
 * @additionalProperties false
 */
export interface GetBlobRequest {
  explorationId: string;
  contentHash: string;
}

// ---------------------------------------------------------------------------
// Recording API (S5): cell revision lookup, output preparation and the
// notebook registry. Plain data only, like the S4 API above.
// ---------------------------------------------------------------------------

/**
 * Ask which revision of a cell holds this code (a run's code is matched to the
 * stored, secret-hidden revisions). `branchId` defaults to the active branch.
 * @additionalProperties false
 */
export interface ResolveCellRevisionRequest {
  explorationId: string;
  cellId: string;
  code: string;
  branchId?: string;
}

/** @additionalProperties false */
export interface ResolveCellRevisionOk {
  status: 'ok';
  /**
   * @asType integer
   * @minimum 1
   */
  cellRevision: number;
}

/** @additionalProperties false */
export interface ResolveCellRevisionUnknownCell {
  status: 'unknown_cell';
}

/** @additionalProperties false */
export interface ResolveCellRevisionCodeDiffers {
  status: 'code_differs';
  /**
   * @asType integer
   * @minimum 1
   */
  currentRevision: number;
}

/** @additionalProperties false */
export interface ResolveCellRevisionUnknownHistory {
  status: 'unknown_history';
}

export type ResolveCellRevisionResponse =
  | ResolveCellRevisionOk
  | ResolveCellRevisionUnknownCell
  | ResolveCellRevisionCodeDiffers
  | ResolveCellRevisionUnknownHistory;

/**
 * Raw nbformat output objects (from a snapshot or a paste) to be turned into
 * output items by the service's one output builder.
 * @additionalProperties false
 */
export interface PrepareOutputsRequest {
  explorationId: string;
  /**
   * Raw nbformat output objects.
   * @maxItems 200
   */
  outputs: Record<string, unknown>[];
}

/**
 * One item per requested output, in the same order.
 * @additionalProperties false
 */
export interface PrepareOutputsResponse {
  apiVersion: ApiVersion;
  items: OutputItem[];
}

/**
 * What a recorder knows of a notebook's content, to tell a move or a copy from
 * a new notebook.
 * @additionalProperties false
 */
export interface NotebookFingerprint {
  /** nbformat version as `major.minor`, for example `4.5`. */
  nbformat: string;
  /** The notebook's own cell ids, when it has stable ones (nbformat 4.5 or newer). */
  cellIds?: string[];
  /** Hash of all cell sources. */
  sourceHash: string;
}

/**
 * A recorder instance announces itself for a notebook (a path). Idempotent.
 * @additionalProperties false
 */
export interface NotebookRegistration {
  path: string;
  editor: Editor;
  /** One recorder instance (for example one browser tab). */
  instanceId: string;
  /** Switch recording on or off for this notebook; absent leaves it as it is. */
  setRecording?: boolean;
  /** True when the editor's cell ids are the notebook's own stable ids. */
  cellIdsStable: boolean;
  fingerprint: NotebookFingerprint;
  /** The editor's temporary cell id to Blaym's cell id, where they differ. */
  cellAliases: Record<string, string>;
  /** True when the editor reports collaboration mode (not supported yet). */
  collaboration?: boolean;
  /** Ask to become the active recorder even if another instance holds it. */
  takeover?: boolean;
}

/**
 * A notebook file was renamed or moved in the editor.
 * @additionalProperties false
 */
export interface NotebookRenameRequest {
  notebookId: string;
  /** The recorder instance that saw the rename. */
  instanceId: string;
  oldPath: string;
  newPath: string;
}

/**
 * The editor is about to save, or has saved, the notebook file, so the watcher
 * can tell its own saves from outside writes.
 * @additionalProperties false
 */
export interface NotebookSaveNotice {
  notebookId: string;
  instanceId: string;
  path: string;
  phase: 'started' | 'finished';
}

/** Why an instance is not the active recorder. */
export type NotebookStatusReason =
  | 'other_recorder_active'
  | 'collaboration_not_supported';

/**
 * A gap still open, for the recorder that opened it to close.
 * @additionalProperties false
 */
export interface OpenGap {
  gapId: string;
  source: GapSource;
  reason: GapReason;
}

/**
 * A quiet notice about how the notebook was identified. `moved`: the file is a notebook moved
 * outside the editor whose old file is gone; its history continues. `copied`: the file is a copy
 * of a notebook that still exists, and gets a new history.
 */
export type NotebookNoticeCode = 'moved' | 'copied';

/** @additionalProperties false */
export interface NotebookNotice {
  code: NotebookNoticeCode;
}

/**
 * The answer to a registration and to the heartbeat.
 * @additionalProperties false
 */
export interface NotebookStatus {
  apiVersion: ApiVersion;
  /** Blaym's id of the notebook; also the history's `explorationId`. */
  notebookId: string;
  explorationId: string;
  /** Whether recording is on for this notebook. */
  recording: boolean;
  /** Whether the asking instance is the active recorder. */
  active: boolean;
  holderInstanceId?: string;
  reason?: NotebookStatusReason;
  /** The server restarted: register again (and resend the aliases). */
  needsRegister: boolean;
  /** The recorder should send a fresh `notebook_snapshot`. */
  needsResync: boolean;
  /**
   * Runs of this notebook still running.
   * @asType integer
   * @minimum 0
   */
  runsOpen: number;
  openGaps: OpenGap[];
  /** The tip revision of every cell (never goes down). */
  cellRevisions: Record<string, number>;
  notices: NotebookNotice[];
}
