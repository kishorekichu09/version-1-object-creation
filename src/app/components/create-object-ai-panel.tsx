import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  X, ArrowLeft, ArrowUp, Sparkles, Zap, Check, Trash2, Plus,
  Type, Mail, Calendar, ListFilter, Hash, DollarSign,
  Paperclip, Link2, Globe, GitBranch, AlignLeft, Lock, Clock,
  Layers, Mic, ChevronDown,
} from "lucide-react";
import {
  wizardFieldToGraph,
  type PanelPreviewNode,
  type PanelPreviewEdge,
} from "./create-object-wizard";

// ─── FIELD TYPE MAPS ───────────────────────────────────────────────────────────
const FT_COLOR: Record<string, string> = {
  "Single-Line": "var(--app-text-secondary)", "Email Address": "#C084FC", "Date Picker": "#FCD34D",
  "Drop-Down": "var(--app-text-danger)", "Multi Select": "var(--app-text-danger)", "Number": "#60A5FA",
  "Currency": "#FCD34D", "Image": "var(--app-text-secondary)", "Lookup": "var(--app-accent-light)",
  "Geolocation": "#34D399", "Master Details": "var(--app-accent-light)", "Multi Line": "var(--app-text-secondary)",
  "Password": "var(--app-text-danger)", "Date & Time": "#FCD34D",
};
const FT_ICON: Record<string, React.ElementType> = {
  "Single-Line": Type, "Email Address": Mail, "Date Picker": Calendar,
  "Drop-Down": ListFilter, "Multi Select": Layers, "Number": Hash,
  "Currency": DollarSign, "Image": Paperclip, "Lookup": Link2,
  "Geolocation": Globe, "Master Details": GitBranch, "Multi Line": AlignLeft,
  "Password": Lock, "Date & Time": Clock,
};

const EDITABLE_FIELD_TYPES = [
  "Single-Line", "Multi Line", "Email Address", "Number", "Currency",
  "Drop-Down", "Multi Select", "Date Picker", "Date & Time", "Lookup", "Image",
] as const;

const QUICK_STARTS = [
  { label: "CRM", prompt: "CRM app with leads, deals and accounts" },
  { label: "HR", prompt: "HR system for employees, payroll and leave" },
  { label: "Commerce", prompt: "E-commerce store with orders and products" },
  { label: "Projects", prompt: "Project management with tasks and sprints" },
  { label: "Finance", prompt: "Finance app with invoices and expenses" },
  { label: "IT Service", prompt: "IT service desk with tickets, assets and incidents" },
] as const;

const INPUT: React.CSSProperties = {
  width: "100%", background: "var(--app-shell-bg-input)", border: "1px solid var(--app-border-strong)",
  borderRadius: 8, padding: "8px 11px", color: "var(--app-text-primary)", fontSize: 13, outline: "none",
  transition: "border-color 0.2s", fontFamily: "inherit", boxSizing: "border-box",
};

const FIELD_LABEL: React.CSSProperties = {
  color: "var(--app-text-secondary)", fontSize: 11, marginBottom: 6, display: "block",
};

const BTN_PRIMARY: React.CSSProperties = {
  display: "inline-flex", alignItems: "center", gap: 6, height: 34, padding: "0 14px",
  borderRadius: 8, border: "none", cursor: "pointer", background: "var(--app-btn-primary-bg)",
  color: "var(--app-btn-primary-text)", fontSize: 13, fontWeight: 600, fontFamily: "inherit",
  boxShadow: "0 2px 8px var(--app-btn-primary-shadow)",
};

const BTN_OUTLINE: React.CSSProperties = {
  display: "inline-flex", alignItems: "center", gap: 6, height: 34, padding: "0 14px",
  borderRadius: 8, cursor: "pointer", background: "transparent",
  border: "1px solid var(--app-border)", color: "var(--app-text-primary)",
  fontSize: 13, fontWeight: 500, fontFamily: "inherit",
};

const BTN_DISABLED: React.CSSProperties = {
  ...BTN_OUTLINE,
  background: "var(--app-border-subtle)",
  border: "1px solid var(--app-border-subtle)",
  color: "var(--app-text-subtle)",
  boxShadow: "none",
  cursor: "not-allowed",
};

const BTN_GHOST: React.CSSProperties = {
  display: "inline-flex", alignItems: "center", gap: 6, border: "none", background: "transparent",
  cursor: "pointer", color: "var(--app-text-muted)", fontSize: 13, fontFamily: "inherit", padding: "4px 8px",
};

/** Continuous cool conic used by the revolving AI prompt-card stroke. */
const AI_STROKE_CONIC =
  "conic-gradient(from 0deg, var(--app-accent), #06B6D4, #34D399, #60A5FA, var(--app-accent))";

/** Compact circular Generate CTA — idle soft accent, active product primary + arrow. */
function AiComposerSendButton({
  onClick,
  active,
}: {
  onClick: () => void;
  active: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!active}
      aria-label="Generate"
      title={active ? "Generate" : "Describe objects to generate"}
      style={{
        width: 36,
        height: 36,
        borderRadius: "50%",
        border: "none",
        flexShrink: 0,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: active ? "pointer" : "default",
        transition: "background 0.18s ease, color 0.18s ease, box-shadow 0.18s ease, transform 0.15s ease",
        background: active
          ? "var(--app-btn-primary-bg)"
          : "color-mix(in srgb, var(--app-accent) 16%, var(--app-shell-bg-elevated))",
        color: active ? "var(--app-btn-primary-text)" : "var(--app-text-accent)",
        boxShadow: active ? "0 2px 10px var(--app-btn-primary-shadow)" : "none",
      }}
    >
      {active ? <ArrowUp size={16} strokeWidth={2.4} /> : <Sparkles size={15} />}
    </button>
  );
}

/** Left-toolbar “+” — same footprint as send; tooltip matches Add context reference. */
function AiComposerAddContextButton({ onClick }: { onClick: () => void }) {
  const [hovered, setHovered] = useState(false);
  return (
    <div style={{ position: "relative", flexShrink: 0 }}>
      <button
        type="button"
        onClick={onClick}
        aria-label="Add context"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
        style={{
          width: 36,
          height: 36,
          borderRadius: "50%",
          border: "1px solid var(--app-border-strong)",
          background: "var(--app-shell-bg-subtle)",
          color: "var(--app-text-secondary)",
          flexShrink: 0,
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
          padding: 0,
          fontFamily: "inherit",
          transition: "background 0.15s ease, border-color 0.15s ease",
        }}
      >
        <Plus size={16} strokeWidth={2.25} />
      </button>
      {hovered && (
        <div
          role="tooltip"
          style={{
            position: "absolute",
            bottom: "calc(100% + 8px)",
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 5,
            padding: "6px 10px",
            borderRadius: 8,
            background: "var(--app-text-primary)",
            color: "var(--app-shell-bg-elevated)",
            fontSize: 12,
            fontWeight: 600,
            whiteSpace: "nowrap",
            pointerEvents: "none",
            boxShadow: "var(--app-shell-shadow)",
          }}
        >
          <span
            aria-hidden
            style={{
              position: "absolute",
              bottom: -5,
              left: "50%",
              transform: "translateX(-50%)",
              width: 0,
              height: 0,
              borderLeft: "5px solid transparent",
              borderRight: "5px solid transparent",
              borderTop: "5px solid var(--app-text-primary)",
            }}
          />
          Add context
        </div>
      )}
    </div>
  );
}

const AI_CHAT_W = 300;
/** Graph object violet — used for object chips in AI review. */
const OBJECT_DOT = "var(--app-graph-object)";

type ClarifyingQuestion = {
  id: string;
  prompt: string;
  options: string[];
};

type ChatEntry =
  | { id: string; kind: "user"; text: string }
  | {
      id: string;
      kind: "assistant";
      text: string;
      working?: boolean;
      duration?: string;
      /** Visual weight in the chat hierarchy */
      tone?: "title" | "body" | "log";
      question?: ClarifyingQuestion;
      questionStep?: number;
      questionTotal?: number;
      selectedOption?: string;
    };

function uid(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function suiteThemeHeading(suiteName: string): string {
  const base = suiteName.replace(/\s*Suite\s*$/i, "").trim() || suiteName;
  return `${base} objects`;
}

function buildThinkingMessage(suiteName: string): string {
  const theme = suiteName.replace(/\s*Suite\s*$/i, "").trim() || suiteName;
  return [
    `Reading your prompt for a ${theme} plan.`,
    "I can see the direction, but a few details are still unclear.",
    "I’ll ask a short set of questions before drafting the structure…",
  ].join("\n");
}

/** Short plan-log line for one object as it appears in the preview. */
function buildObjectPlanLogLine(obj: GenObject, fieldCount: number): string {
  if (fieldCount <= 0) {
    return `Adding ${obj.name} to the plan — ${obj.description.toLowerCase()}.`;
  }
  const fields = obj.fields.slice(0, fieldCount);
  const labels = fields.map(f => f.label);
  const shown = labels.slice(0, 3);
  const extra = labels.length > shown.length ? ` (+${labels.length - shown.length})` : "";
  return `Drafted ${obj.name} fields: ${shown.join(", ")}${extra}.`;
}

/** Four clarifying questions with selectable options (asked one at a time). */
function buildClarifyingQuestions(suite: GenSuite): ClarifyingQuestion[] {
  const theme = suite.suiteName.replace(/\s*Suite\s*$/i, "").trim() || suite.suiteName;
  const names = suite.objects.map(o => o.name);
  const primary = names[0] ?? "Primary";
  const secondary = names[1] ?? names[0] ?? "Related";
  const keyed = theme.toLowerCase();

  if (keyed.includes("crm")) {
    return [
      {
        id: "crm-users",
        prompt: "Who will primarily work in this CRM day to day, and whose workflow should the objects optimize for first?",
        options: [
          "Mostly the sales team closing pipeline and following up on leads",
          "Mostly support or customer-success teams managing relationships",
          "Partner or channel teams collaborating on shared accounts",
          "A mixed group of sales, support, and partners sharing the same model",
        ],
      },
      {
        id: "crm-people",
        prompt: "How should people be represented before they become customers — should Lead and Contact stay separate?",
        options: [
          "Keep Lead and Contact as separate objects with a clear conversion path",
          "Use one shared people object and distinguish status with fields",
          "Start with Contact only and capture prospects as a Contact status",
          "I’m not sure yet — suggest the simplest pattern for a first release",
        ],
      },
      {
        id: "crm-deals",
        prompt: "How detailed should Deal tracking be in the first version of this plan?",
        options: [
          "Simple pipeline stages with amount and close date are enough",
          "Stages plus manager approvals before a deal can move forward",
          "Support multi-currency deal values and region-specific stages",
          "Keep Deal minimal for now — mainly value and owner, refine later",
        ],
      },
      {
        id: "crm-connect",
        prompt: "Which external connection should this plan be designed around first?",
        options: [
          "Email and calendar so activities stay tied to people and deals",
          "Syncing with an existing external CRM as the system of record",
          "Marketing tools that feed leads and campaign attribution",
          "No integrations yet — focus on a clean core object model first",
        ],
      },
    ];
  }
  if (keyed.includes("hr")) {
    return [
      {
        id: "hr-audience",
        prompt: "Who should this HR model cover in the first release?",
        options: [
          "Full-time employees only, with a lean employee record",
          "Employees and contractors together in the same workforce model",
          "Employees, contractors, and vendors that interact with HR processes",
          "I’m not sure yet — start with employees and leave room to expand",
        ],
      },
      {
        id: "hr-focus",
        prompt: "Which HR process should the first object plan optimize for?",
        options: [
          "Onboarding and employee setup from offer to day one",
          "Leave and attendance requests with visible balances",
          "Payroll-related records and pay-cycle inputs",
          "Balance onboarding, leave, and payroll evenly in v1",
        ],
      },
      {
        id: "hr-approvals",
        prompt: "How should approvals work inside this plan?",
        options: [
          "Managers approve both leave and expenses in this model",
          "Managers approve leave only; expenses stay outside for now",
          "Skip in-app approvals for v1 and keep statuses manual",
          "Approvals will happen in another tool — just store the outcome",
        ],
      },
      {
        id: "hr-org",
        prompt: "How important is org structure on day one?",
        options: [
          "Need department and reporting manager relationships immediately",
          "Need reporting manager only; departments can wait",
          "Keep a flat workforce model with no hierarchy yet",
          "Decide hierarchy later after the core employee fields settle",
        ],
      },
    ];
  }
  if (keyed.includes("commerce") || keyed.includes("e-commerce") || keyed.includes("store")) {
    return [
      {
        id: "ecom-goods",
        prompt: "What kind of catalog should this commerce plan support first?",
        options: [
          "Physical products that need shipping and inventory",
          "Digital goods delivered without warehouse fulfillment",
          "Both physical and digital products in the same catalog",
          "Services or bookings more than a traditional product catalog",
        ],
      },
      {
        id: "ecom-fulfill",
        prompt: "How complex should order fulfillment be in the first plan?",
        options: [
          "Single warehouse with a simple fulfillment status flow",
          "Multi-warehouse inventory and location-aware fulfillment",
          "Digital delivery only — no warehouse objects needed",
          "Keep fulfillment very light for v1 and expand after launch",
        ],
      },
      {
        id: "ecom-checkout",
        prompt: "How should buyers be modeled at checkout?",
        options: [
          "Registered customers only with saved profiles",
          "Support guest checkout as well as registered customers",
          "B2B account-based buying with company-level orders",
          "I’m not sure yet — recommend the simplest checkout model",
        ],
      },
      {
        id: "ecom-pricing",
        prompt: "Which pricing behavior should the plan emphasize first?",
        options: [
          "Promotions and discount rules on products and orders",
          "Tax calculation fields and tax-ready order totals",
          "Subscription or recurring billing structures",
          "Basic unit price only — add advanced pricing later",
        ],
      },
    ];
  }
  if (keyed.includes("project")) {
    return [
      {
        id: "pm-work",
        prompt: "What should be the main unit of work in this plan?",
        options: [
          "Projects as the primary container, with tasks underneath",
          "Tasks as the primary work item people update daily",
          "Projects and tasks are equally important from day one",
          "Sprint or agile work items more than classic projects",
        ],
      },
      {
        id: "pm-style",
        prompt: "Which planning style should the first model support?",
        options: [
          "Classic project plans with start and end dates",
          "Sprint-based agile planning with iterations",
          "Kanban-style boards without strict sprint cycles",
          "A mixed model that can support dates and agile fields",
        ],
      },
      {
        id: "pm-assign",
        prompt: "How is work usually assigned in your team?",
        options: [
          "Project managers assign work across the team",
          "Team leads assign work within their groups",
          "Individuals mostly self-assign from a shared backlog",
          "Assignment is mixed depending on the project",
        ],
      },
      {
        id: "pm-time",
        prompt: "Should estimating or time tracking be part of v1?",
        options: [
          "Estimates only — no time logging yet",
          "Time tracking on tasks from the start",
          "Both estimates and logged time in the first plan",
          "Neither yet — focus on status and ownership first",
        ],
      },
    ];
  }
  if (keyed.includes("finance")) {
    return [
      {
        id: "fin-focus",
        prompt: "What should this finance plan prioritize first?",
        options: [
          "Customer invoicing and payment status",
          "Employee or operational expense tracking",
          "Department budgets and spend visibility",
          "Invoice, expense, and budget objects together in v1",
        ],
      },
      {
        id: "fin-currency",
        prompt: "How should currency and tax be handled in the first release?",
        options: [
          "Support multi-currency amounts and tax fields together",
          "Single currency with tax fields ready on financial records",
          "Single currency and no tax complexity yet",
          "Decide later — keep money fields simple for now",
        ],
      },
      {
        id: "fin-approve",
        prompt: "Who should approve expenses and invoices in this model?",
        options: [
          "Line managers approve before finance reviews",
          "Finance team owns approvals end to end",
          "Both managers and finance are part of the approval path",
          "No approval workflow in v1 — statuses are updated manually",
        ],
      },
      {
        id: "fin-coa",
        prompt: "Should accounts connect to a chart of accounts early?",
        options: [
          "Yes — chart-of-accounts mapping is required in v1",
          "Optional mapping is enough for the first release",
          "Not needed — keep a simpler account list",
          "We’ll import the chart later; don’t block the plan on it",
        ],
      },
    ];
  }
  if (keyed.includes("it") || keyed.includes("service")) {
    return [
      {
        id: "it-priority",
        prompt: "What should the first IT service plan prioritize?",
        options: [
          "Support tickets and request handling",
          "Asset tracking as the foundation",
          "Incident response and major-issue handling",
          "A broader ITSM set spanning tickets, assets, and incidents",
        ],
      },
      {
        id: "it-requester",
        prompt: "Who should be able to raise requests in this model?",
        options: [
          "Internal employees only",
          "Employees plus external customers or vendors",
          "Service agents create records on behalf of requesters",
          "A mixed model depending on the request type",
        ],
      },
      {
        id: "it-sla",
        prompt: "How much service-level structure do tickets need on day one?",
        options: [
          "Full SLAs, priorities, and assignment queues",
          "Priority and status are enough without formal SLAs",
          "A simple open / in-progress / closed flow only",
          "Defer SLA design until after the core ticket fields are set",
        ],
      },
      {
        id: "it-ci",
        prompt: "Should assets or configuration items link to incidents early?",
        options: [
          "Yes — every incident should be able to reference related assets",
          "Optional links are fine; don’t require them",
          "Keep assets separate from incidents for now",
          "Decide after we see how agents work the first ticket flow",
        ],
      },
    ];
  }

  return [
    {
      id: "gen-users",
      prompt: `Who are the main users this ${theme} plan should optimize for first?`,
      options: [
        "Internal teams operating the process day to day",
        "External customers interacting with the records",
        "Both internal operators and external customers",
        "I’m not sure yet — recommend a practical default",
      ],
    },
    {
      id: "gen-core",
      prompt: `Which object should act as the system of record in this plan?`,
      options: [
        `${primary} should be the primary system of record`,
        `${secondary} should own the main workflow`,
        `${primary} and ${secondary} are equally central`,
        "Undecided — propose the simplest core object",
      ],
    },
    {
      id: "gen-scope",
      prompt: "How wide should the first release be?",
      options: [
        `Start with ${names.slice(0, 2).join(" and ") || "the core objects"} only`,
        `Include ${names.slice(0, 3).join(", ") || "most planned objects"} in v1`,
        "Include all planned objects in the first draft",
        "Start even smaller and grow after validation",
      ],
    },
    {
      id: "gen-rules",
      prompt: "Which rule should the plan account for before we draft fields?",
      options: [
        "Approval steps between statuses or roles",
        "Integrations with tools outside this app",
        "Compliance or retention requirements",
        "None — keep the first plan intentionally lean",
      ],
    },
  ];
}

function BlinkDot() {
  return (
    <span
      aria-hidden
      style={{
        display: "inline-block",
        width: 6,
        height: 6,
        borderRadius: "50%",
        background: "var(--app-accent)",
        marginTop: 6,
        flexShrink: 0,
        animation: "aiPulse 1s ease-in-out infinite",
      }}
    />
  );
}

function AiChatSidebar({
  entries,
  changeDraft,
  onChangeDraft,
  onSubmitChange,
  changeBusy,
  askDisabled,
  inputPlaceholder,
  onSelectQuestionOption,
}: {
  entries: ChatEntry[];
  changeDraft: string;
  onChangeDraft: (v: string) => void;
  onSubmitChange: () => void;
  changeBusy: boolean;
  askDisabled?: boolean;
  inputPlaceholder?: string;
  onSelectQuestionOption?: (entryId: string, option: string) => void;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [entries, changeBusy]);

  const canSend = Boolean(changeDraft.trim()) && !changeBusy && !askDisabled;
  let lastAssistantIdx = -1;
  for (let i = entries.length - 1; i >= 0; i--) {
    if (entries[i]?.kind === "assistant") {
      lastAssistantIdx = i;
      break;
    }
  }

  return (
    <div
      className="pointer-events-auto fixed z-[60] flex flex-col"
      style={{
        left: 0,
        top: 56,
        bottom: 0,
        width: AI_CHAT_W,
        background: "var(--app-shell-bg-elevated)",
        borderRight: "1px solid var(--app-border)",
      }}
    >
      <style>{`@keyframes aiPulse{0%,100%{opacity:0.45}50%{opacity:1}}`}</style>
      <div
        ref={listRef}
        className="ai-chat-scroll flex-1 overflow-y-auto px-3 py-4"
        style={{ minHeight: 0 }}
      >
        {entries.map((entry, entryIndex) => {
          if (entry.kind === "user") {
            return (
              <div key={entry.id} className="flex items-start gap-2" style={{ marginBottom: 16 }}>
                <div
                  style={{
                    flex: 1,
                    padding: "10px 12px",
                    borderRadius: 14,
                    background: "var(--app-shell-bg-subtle)",
                    color: "var(--app-text-primary)",
                    fontSize: 13,
                    lineHeight: 1.5,
                    whiteSpace: "pre-wrap",
                  }}
                >
                  {entry.text}
                </div>
                <div
                  aria-hidden
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: "50%",
                    flexShrink: 0,
                    marginTop: 2,
                    background: "color-mix(in srgb, #14B8A6 22%, var(--app-shell-bg-subtle))",
                    color: "#0F766E",
                    fontSize: 11,
                    fontWeight: 700,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  U
                </div>
              </div>
            );
          }

          const lines = entry.text.split("\n").filter(Boolean);
          const titleLine = entry.tone === "log" ? null : lines[0];
          const bodyLines = entry.tone === "log" ? lines : lines.slice(1);
          const isQuestion = Boolean(entry.question);
          const answered = Boolean(entry.selectedOption);
          const showActionDot = entryIndex === lastAssistantIdx;

          return (
            <div key={entry.id} style={{ marginBottom: 18 }}>
              {(entry.duration || entry.working) && (
                <div
                  style={{
                    marginBottom: 6,
                    color: "var(--app-text-subtle)",
                    fontSize: 11,
                    fontWeight: 550,
                    letterSpacing: "0.02em",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  {entry.working ? "planning your object structure..." : entry.duration}
                  <ChevronDown size={11} style={{ transform: "rotate(-90deg)", opacity: 0.7 }} />
                </div>
              )}

              <div className="flex items-start gap-2">
                {showActionDot ? <BlinkDot /> : <span style={{ width: 6, flexShrink: 0 }} />}
                <div style={{ minWidth: 0, flex: 1 }}>
                  {titleLine && (
                    <div
                      style={{
                        color: "var(--app-text-primary)",
                        fontSize: 13,
                        fontWeight: 650,
                        lineHeight: 1.45,
                        marginBottom: bodyLines.length || isQuestion ? 4 : 0,
                      }}
                    >
                      {titleLine}
                    </div>
                  )}

                  {(entry.tone === "log" ? lines : bodyLines).map((line, li) => (
                    <div
                      key={li}
                      style={{
                        color: entry.tone === "log" ? "var(--app-text-secondary)" : "var(--app-text-muted)",
                        fontSize: entry.tone === "log" ? 12 : 12.5,
                        lineHeight: 1.5,
                        marginBottom: 2,
                      }}
                    >
                      {line}
                    </div>
                  ))}

                  {entry.question && (
                    <div className="flex flex-col gap-1.5" style={{ marginTop: 10 }}>
                      {entry.question.options.map(option => {
                        const selected = entry.selectedOption === option;
                        const locked = answered;
                        return (
                          <button
                            key={option}
                            type="button"
                            disabled={locked || changeBusy || askDisabled}
                            onClick={() => onSelectQuestionOption?.(entry.id, option)}
                            style={{
                              textAlign: "left",
                              borderRadius: 10,
                              border: `1px solid ${
                                selected
                                  ? "var(--app-border-accent)"
                                  : "var(--app-border)"
                              }`,
                              background: selected
                                ? "color-mix(in srgb, var(--app-accent) 14%, transparent)"
                                : "var(--app-shell-bg-subtle)",
                              color: "var(--app-text-primary)",
                              fontSize: 12.5,
                              fontWeight: 400,
                              lineHeight: 1.4,
                              padding: "8px 10px",
                              cursor: locked || changeBusy || askDisabled ? "default" : "pointer",
                              opacity: locked && !selected ? 0.55 : 1,
                              fontFamily: "inherit",
                            }}
                          >
                            {option}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="shrink-0 px-3 pb-3 pt-1">
        <div
          style={{
            borderRadius: 16,
            border: "1px solid var(--app-border)",
            background: "var(--app-shell-bg-input)",
            padding: "10px 10px 8px",
            boxShadow: "var(--app-search-shadow)",
          }}
        >
          <textarea
            id="ai-change-prompt"
            value={changeDraft}
            onChange={e => onChangeDraft(e.target.value)}
            disabled={askDisabled || changeBusy}
            rows={2}
            placeholder={inputPlaceholder ?? (askDisabled ? "Planning…" : "Ask for changes")}
            onKeyDown={e => {
              if (e.key === "Enter" && !e.shiftKey && canSend) {
                e.preventDefault();
                onSubmitChange();
              }
            }}
            style={{
              width: "100%",
              border: "none",
              outline: "none",
              resize: "none",
              background: "transparent",
              color: "var(--app-text-primary)",
              fontSize: 13,
              lineHeight: 1.45,
              fontFamily: "inherit",
              minHeight: 40,
              opacity: askDisabled ? 0.6 : 1,
            }}
          />
          <div className="flex items-center gap-1.5" style={{ marginTop: 4 }}>
            <button
              type="button"
              aria-label="Add context"
              disabled={askDisabled || changeBusy}
              onClick={() => {
                const el = document.getElementById("ai-change-prompt") as HTMLTextAreaElement | null;
                el?.focus();
              }}
              style={{
                width: 30,
                height: 30,
                borderRadius: "50%",
                border: "1px solid var(--app-border)",
                background: "transparent",
                color: "var(--app-text-secondary)",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: askDisabled || changeBusy ? "default" : "pointer",
                opacity: askDisabled || changeBusy ? 0.5 : 1,
                flexShrink: 0,
              }}
            >
              <Plus size={14} />
            </button>
            <div className="flex-1" />
            <button
              type="button"
              style={{
                height: 28,
                padding: "0 8px",
                borderRadius: 8,
                border: "none",
                background: "transparent",
                color: "var(--app-text-muted)",
                fontSize: 12,
                fontWeight: 550,
                fontFamily: "inherit",
                cursor: "default",
                display: "inline-flex",
                alignItems: "center",
                gap: 2,
              }}
            >
              Default <ChevronDown size={12} />
            </button>
            {canSend ? (
              <button
                type="button"
                aria-label="Apply changes"
                onClick={onSubmitChange}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: "50%",
                  border: "none",
                  flexShrink: 0,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  background: "var(--app-btn-primary-bg)",
                  color: "var(--app-btn-primary-text)",
                  boxShadow: "0 2px 8px var(--app-btn-primary-shadow)",
                }}
              >
                <ArrowUp size={14} strokeWidth={2.4} />
              </button>
            ) : (
              <button
                type="button"
                aria-label="Voice input"
                disabled
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: "50%",
                  border: "none",
                  flexShrink: 0,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: "color-mix(in srgb, var(--app-accent) 14%, transparent)",
                  color: "var(--app-text-accent)",
                  cursor: "default",
                  opacity: askDisabled ? 0.5 : 1,
                }}
              >
                <Mic size={14} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

const META_LABEL: React.CSSProperties = {
  color: "var(--app-text-muted)",
  fontSize: 10,
  letterSpacing: "0.08em",
  fontWeight: 600,
  marginBottom: 8,
  textTransform: "uppercase",
};

// ─── MULTI-OBJECT SUITE TYPES ──────────────────────────────────────────────────
interface GenField {
  label: string;
  type: string;
  required: boolean;
  relatedObjectId?: string;
}
interface GenObject { name: string; description: string; color: string; fields: GenField[]; }
interface GenSuite { suiteName: string; prompt: string; objects: GenObject[]; }

function normalizeToken(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/** Infer Lookup targets from field labels against sibling objects in the suite. */
function enrichLookupRelations(objects: GenObject[]): GenObject[] {
  return objects.map((obj, oi) => ({
    ...obj,
    fields: obj.fields.map(field => {
      if (field.type !== "Lookup" && field.type !== "Master Details") {
        return { ...field, relatedObjectId: undefined };
      }
      const labelToken = normalizeToken(field.label);
      let bestIdx = -1;
      let bestScore = 0;
      objects.forEach((candidate, ci) => {
        if (ci === oi) return;
        const nameToken = normalizeToken(candidate.name);
        if (!nameToken) return;
        let score = 0;
        if (labelToken === nameToken) score = 3;
        else if (labelToken.includes(nameToken) || nameToken.includes(labelToken)) score = 2;
        else if (labelToken.startsWith(nameToken) || nameToken.startsWith(labelToken)) score = 1;
        if (score > bestScore) {
          bestScore = score;
          bestIdx = ci;
        }
      });
      return {
        ...field,
        relatedObjectId: bestIdx >= 0 ? `__ai_obj${bestIdx}__` : undefined,
      };
    }),
  }));
}

function buildSuiteObjEdges(objects: GenObject[]): Array<{ from: string; to: string }> {
  const edges: Array<{ from: string; to: string }> = [];
  const seen = new Set<string>();
  objects.forEach((obj, oi) => {
    const fromId = `__ai_obj${oi}__`;
    obj.fields.forEach(field => {
      if (!field.relatedObjectId || field.relatedObjectId === fromId) return;
      const key = `${fromId}->${field.relatedObjectId}`;
      if (seen.has(key)) return;
      seen.add(key);
      edges.push({ from: fromId, to: field.relatedObjectId });
    });
  });
  return edges;
}

/** Lightweight prompt → model edits for “Ask for changes” (prototype). */
function applyChangePrompt(objects: GenObject[], change: string): { objects: GenObject[]; summary: string; cardTitle: string } {
  const q = change.toLowerCase();
  const next = objects.map(o => ({ ...o, fields: o.fields.map(f => ({ ...f })) }));
  if (next.length === 0) {
    return { objects: next, summary: "No objects to update yet.", cardTitle: "No changes applied" };
  }

  const namedObject = next.find(o => q.includes(o.name.toLowerCase())) ?? next[0];

  if (/\b(add|create)\b/.test(q) && /\bfield\b/.test(q)) {
    const labelMatch = change.match(
      /(?:add|create)(?:\s+a)?\s+(?:new\s+)?field\s+(?:called\s+|named\s+)?["']?([A-Za-z][\w\s/-]{0,40})/i,
    );
    const label = (labelMatch?.[1] ?? "Notes").trim().replace(/[."]+$/, "");
    const type =
      /\bemail\b/.test(q) ? "Email Address"
        : /\bdate\b/.test(q) ? "Date Picker"
          : /\bnumber|amount|count\b/.test(q) ? "Number"
            : /\bcurrency|money|price\b/.test(q) ? "Currency"
              : "Single-Line";
    namedObject.fields.push({ label, type, required: /\brequired\b/.test(q) });
    return {
      objects: enrichLookupRelations(next),
      summary: `Done. Added "${label}" (${type}) to ${namedObject.name}.`,
      cardTitle: `Add ${label} field`,
    };
  }

  if (/\b(remove|delete)\b/.test(q) && /\bfield\b/.test(q)) {
    const targetField = namedObject.fields.find(f => q.includes(f.label.toLowerCase()));
    if (targetField && namedObject.fields.length > 1) {
      namedObject.fields = namedObject.fields.filter(f => f !== targetField);
      return {
        objects: enrichLookupRelations(next),
        summary: `Done. Removed "${targetField.label}" from ${namedObject.name}.`,
        cardTitle: `Remove ${targetField.label}`,
      };
    }
  }

  if (/\brename\b/.test(q)) {
    const renameMatch = change.match(/rename\s+["']?([A-Za-z][\w\s-]*)["']?\s+to\s+["']?([A-Za-z][\w\s-]*)["']?/i);
    if (renameMatch) {
      const from = renameMatch[1].trim().toLowerCase();
      const to = renameMatch[2].trim();
      const obj = next.find(o => o.name.toLowerCase() === from);
      if (obj) {
        obj.name = to;
        return { objects: enrichLookupRelations(next), summary: `Done. Renamed object to "${to}".`, cardTitle: `Rename to ${to}` };
      }
      const field = namedObject.fields.find(f => f.label.toLowerCase() === from);
      if (field) {
        field.label = to;
        return {
          objects: enrichLookupRelations(next),
          summary: `Done. Renamed field to "${to}" on ${namedObject.name}.`,
          cardTitle: `Rename field to ${to}`,
        };
      }
    }
  }

  if (/\b(description|describe)\b/.test(q)) {
    namedObject.description = change.replace(/^.*?(?:description|describe)\s*(?:to|as|:)?\s*/i, "").trim() || namedObject.description;
    return {
      objects: enrichLookupRelations(next),
      summary: `Done. Updated description for ${namedObject.name}.`,
      cardTitle: `Update ${namedObject.name} description`,
    };
  }

  if (!namedObject.fields.some(f => f.label.toLowerCase() === "notes")) {
    namedObject.fields.push({ label: "Notes", type: "Multi Line", required: false });
    return {
      objects: enrichLookupRelations(next),
      summary: `Done. Applied your change on ${namedObject.name} (added Notes). You can refine further.`,
      cardTitle: `Update ${namedObject.name}`,
    };
  }

  namedObject.description = namedObject.description
    ? `${namedObject.description} · Updated from prompt`
    : `Updated from: ${change.slice(0, 80)}`;
  return {
    objects: enrichLookupRelations(next),
    summary: `Done. Updated ${namedObject.name} from your prompt. Select fields on the right to fine-tune.`,
    cardTitle: `Refine ${namedObject.name}`,
  };
}

function AiShellHeader({
  title,
  subtitle,
  onBack,
  backLabel = "Back",
  backDisabled = false,
  right = null,
}: {
  title: string;
  subtitle: string;
  onBack: () => void;
  backLabel?: string;
  backDisabled?: boolean;
  right?: React.ReactNode;
}) {
  return (
    <div
      className="relative flex items-center gap-4 px-6 shrink-0"
      style={{ height: 56, borderBottom: "1px solid var(--app-border)", background: "var(--app-shell-bg-elevated)" }}
    >
      <div className="flex items-center gap-4 min-w-0 flex-1">
        <button
          type="button"
          onClick={onBack}
          disabled={backDisabled}
          aria-label={backLabel}
          style={{
            ...BTN_GHOST,
            width: backLabel === "Close" ? 32 : undefined,
            height: 32,
            placeContent: "center",
            padding: backLabel === "Close" ? 0 : "4px 8px",
            color: backDisabled ? "var(--app-text-subtle)" : "var(--app-text-muted)",
            cursor: backDisabled ? "not-allowed" : "pointer",
          }}
        >
          {backLabel === "Close" ? <X size={16} /> : <><ArrowLeft size={14} /> {backLabel}</>}
        </button>
        <div style={{ width: 1, height: 22, background: "var(--app-border)", flexShrink: 0 }} />
        <div className="min-w-0 overflow-hidden">
          <div style={{ color: "var(--app-text-primary)", fontSize: 14, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {title}
          </div>
          <div style={{ color: "var(--app-text-muted)", fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {subtitle}
          </div>
        </div>
      </div>
      {right != null && (
        <div className="flex items-center justify-end flex-1 min-w-0 gap-2">
          {right}
        </div>
      )}
    </div>
  );
}

// ─── SUITE DEFINITIONS (5 objects × 7-8 fields each) ──────────────────────────
const SUITES: Record<string, GenSuite> = {
  crm: {
    suiteName: "CRM Suite", prompt: "",
    objects: [
      { name: "Lead", color: "var(--app-accent-light)", description: "Sales leads and prospects",
        fields: [
          { label: "Full Name",    type: "Single-Line",  required: true  },
          { label: "Email",        type: "Email Address", required: true  },
          { label: "Phone",        type: "Single-Line",  required: false },
          { label: "Company",      type: "Single-Line",  required: false },
          { label: "Lead Source",  type: "Drop-Down",    required: false },
          { label: "Status",       type: "Drop-Down",    required: true  },
          { label: "Deal Value",   type: "Currency",     required: false },
          { label: "Notes",        type: "Multi Line",   required: false },
        ]},
      { name: "Contact", color: "var(--app-text-accent-muted)", description: "Customer contact profiles",
        fields: [
          { label: "First Name",   type: "Single-Line",  required: true  },
          { label: "Last Name",    type: "Single-Line",  required: true  },
          { label: "Email",        type: "Email Address", required: true  },
          { label: "Phone",        type: "Single-Line",  required: false },
          { label: "Job Title",    type: "Single-Line",  required: false },
          { label: "Account",      type: "Lookup",       required: false },
          { label: "Last Contacted",type: "Date Picker", required: false },
        ]},
      { name: "Deal", color: "var(--app-accent)", description: "Active deals and opportunities",
        fields: [
          { label: "Deal Name",    type: "Single-Line",  required: true  },
          { label: "Amount",       type: "Currency",     required: true  },
          { label: "Stage",        type: "Drop-Down",    required: true  },
          { label: "Close Date",   type: "Date Picker",  required: false },
          { label: "Probability",  type: "Number",       required: false },
          { label: "Owner",        type: "Lookup",       required: false },
          { label: "Description",  type: "Multi Line",   required: false },
          { label: "Tags",         type: "Multi Select", required: false },
        ]},
      { name: "Account", color: "#4F46E5", description: "Company accounts and organizations",
        fields: [
          { label: "Company Name", type: "Single-Line",  required: true  },
          { label: "Industry",     type: "Drop-Down",    required: false },
          { label: "Website",      type: "Single-Line",  required: false },
          { label: "Annual Revenue",type: "Currency",    required: false },
          { label: "Employee Count",type: "Number",      required: false },
          { label: "Country",      type: "Drop-Down",    required: false },
          { label: "Status",       type: "Drop-Down",    required: true  },
        ]},
      { name: "Activity", color: "#C7D2FE", description: "Calls, emails and meetings",
        fields: [
          { label: "Subject",      type: "Single-Line",  required: true  },
          { label: "Type",         type: "Drop-Down",    required: true  },
          { label: "Due Date",     type: "Date & Time",  required: false },
          { label: "Status",       type: "Drop-Down",    required: true  },
          { label: "Related To",   type: "Lookup",       required: false },
          { label: "Priority",     type: "Drop-Down",    required: false },
          { label: "Notes",        type: "Multi Line",   required: false },
        ]},
    ],
  },
  hr: {
    suiteName: "HR Suite", prompt: "",
    objects: [
      { name: "Employee", color: "#34D399", description: "Employee records and profiles",
        fields: [
          { label: "Employee ID",  type: "Single-Line",  required: true  },
          { label: "First Name",   type: "Single-Line",  required: true  },
          { label: "Last Name",    type: "Single-Line",  required: true  },
          { label: "Email",        type: "Email Address", required: true  },
          { label: "Department",   type: "Lookup",       required: true  },
          { label: "Job Title",    type: "Single-Line",  required: false },
          { label: "Hire Date",    type: "Date Picker",  required: true  },
          { label: "Salary",       type: "Currency",     required: false },
        ]},
      { name: "Department", color: "#6EE7B7", description: "Organizational departments",
        fields: [
          { label: "Dept Name",    type: "Single-Line",  required: true  },
          { label: "Manager",      type: "Lookup",       required: false },
          { label: "Budget",       type: "Currency",     required: false },
          { label: "Location",     type: "Single-Line",  required: false },
          { label: "Head Count",   type: "Number",       required: false },
          { label: "Status",       type: "Drop-Down",    required: true  },
          { label: "Description",  type: "Multi Line",   required: false },
        ]},
      { name: "Leave Request", color: "#10B981", description: "Employee leave applications",
        fields: [
          { label: "Employee",     type: "Lookup",       required: true  },
          { label: "Leave Type",   type: "Drop-Down",    required: true  },
          { label: "Start Date",   type: "Date Picker",  required: true  },
          { label: "End Date",     type: "Date Picker",  required: true  },
          { label: "Status",       type: "Drop-Down",    required: true  },
          { label: "Days",         type: "Number",       required: false },
          { label: "Reason",       type: "Multi Line",   required: false },
          { label: "Approved By",  type: "Lookup",       required: false },
        ]},
      { name: "Attendance", color: "#059669", description: "Daily attendance tracking",
        fields: [
          { label: "Employee",     type: "Lookup",       required: true  },
          { label: "Date",         type: "Date Picker",  required: true  },
          { label: "Check In",     type: "Date & Time",  required: false },
          { label: "Check Out",    type: "Date & Time",  required: false },
          { label: "Hours Worked", type: "Number",       required: false },
          { label: "Status",       type: "Drop-Down",    required: true  },
          { label: "Notes",        type: "Multi Line",   required: false },
        ]},
      { name: "Payroll", color: "#047857", description: "Monthly payroll and compensation",
        fields: [
          { label: "Employee",     type: "Lookup",       required: true  },
          { label: "Pay Period",   type: "Single-Line",  required: true  },
          { label: "Basic Salary", type: "Currency",     required: true  },
          { label: "Allowances",   type: "Currency",     required: false },
          { label: "Deductions",   type: "Currency",     required: false },
          { label: "Net Pay",      type: "Currency",     required: true  },
          { label: "Payment Date", type: "Date Picker",  required: true  },
          { label: "Status",       type: "Drop-Down",    required: true  },
        ]},
    ],
  },
  finance: {
    suiteName: "Finance Suite", prompt: "",
    objects: [
      { name: "Invoice", color: "#FCD34D", description: "Client invoices and billing",
        fields: [
          { label: "Invoice No.",  type: "Single-Line",  required: true  },
          { label: "Client",       type: "Lookup",       required: true  },
          { label: "Amount",       type: "Currency",     required: true  },
          { label: "Issue Date",   type: "Date Picker",  required: true  },
          { label: "Due Date",     type: "Date Picker",  required: true  },
          { label: "Status",       type: "Drop-Down",    required: true  },
          { label: "Tax",          type: "Currency",     required: false },
          { label: "Notes",        type: "Multi Line",   required: false },
        ]},
      { name: "Payment", color: "#F59E0B", description: "Payment records and transactions",
        fields: [
          { label: "Invoice",      type: "Lookup",       required: true  },
          { label: "Amount",       type: "Currency",     required: true  },
          { label: "Payment Date", type: "Date Picker",  required: true  },
          { label: "Method",       type: "Drop-Down",    required: true  },
          { label: "Reference",    type: "Single-Line",  required: false },
          { label: "Status",       type: "Drop-Down",    required: true  },
          { label: "Notes",        type: "Multi Line",   required: false },
        ]},
      { name: "Expense", color: "#D97706", description: "Business expense tracking",
        fields: [
          { label: "Category",     type: "Drop-Down",    required: true  },
          { label: "Amount",       type: "Currency",     required: true  },
          { label: "Date",         type: "Date Picker",  required: true  },
          { label: "Submitted By", type: "Lookup",       required: true  },
          { label: "Receipt",      type: "Image",        required: false },
          { label: "Status",       type: "Drop-Down",    required: true  },
          { label: "Description",  type: "Multi Line",   required: false },
          { label: "Approved By",  type: "Lookup",       required: false },
        ]},
      { name: "Budget", color: "#B45309", description: "Departmental budgets and forecasts",
        fields: [
          { label: "Department",   type: "Lookup",       required: true  },
          { label: "Period",       type: "Single-Line",  required: true  },
          { label: "Total Budget", type: "Currency",     required: true  },
          { label: "Spent",        type: "Currency",     required: false },
          { label: "Remaining",    type: "Currency",     required: false },
          { label: "Status",       type: "Drop-Down",    required: true  },
          { label: "Notes",        type: "Multi Line",   required: false },
        ]},
      { name: "Account", color: "#92400E", description: "Chart of accounts and balances",
        fields: [
          { label: "Account Name", type: "Single-Line",  required: true  },
          { label: "Account Type", type: "Drop-Down",    required: true  },
          { label: "Balance",      type: "Currency",     required: false },
          { label: "Currency",     type: "Drop-Down",    required: true  },
          { label: "Account No.",  type: "Single-Line",  required: false },
          { label: "Status",       type: "Drop-Down",    required: true  },
          { label: "Description",  type: "Multi Line",   required: false },
        ]},
    ],
  },
  project: {
    suiteName: "Project Management Suite", prompt: "",
    objects: [
      { name: "Project", color: "#60A5FA", description: "Projects and initiatives",
        fields: [
          { label: "Project Name", type: "Single-Line",  required: true  },
          { label: "Description",  type: "Multi Line",   required: false },
          { label: "Start Date",   type: "Date Picker",  required: false },
          { label: "End Date",     type: "Date Picker",  required: false },
          { label: "Status",       type: "Drop-Down",    required: true  },
          { label: "Manager",      type: "Lookup",       required: false },
          { label: "Priority",     type: "Drop-Down",    required: true  },
          { label: "Budget",       type: "Currency",     required: false },
        ]},
      { name: "Task", color: "#93C5FD", description: "Tasks and work items",
        fields: [
          { label: "Title",        type: "Single-Line",  required: true  },
          { label: "Project",      type: "Lookup",       required: true  },
          { label: "Assignee",     type: "Lookup",       required: false },
          { label: "Due Date",     type: "Date & Time",  required: false },
          { label: "Priority",     type: "Drop-Down",    required: true  },
          { label: "Status",       type: "Drop-Down",    required: true  },
          { label: "Description",  type: "Multi Line",   required: false },
          { label: "Tags",         type: "Multi Select", required: false },
        ]},
      { name: "Milestone", color: "#3B82F6", description: "Project milestones and checkpoints",
        fields: [
          { label: "Name",         type: "Single-Line",  required: true  },
          { label: "Project",      type: "Lookup",       required: true  },
          { label: "Due Date",     type: "Date Picker",  required: true  },
          { label: "Status",       type: "Drop-Down",    required: true  },
          { label: "Description",  type: "Multi Line",   required: false },
          { label: "Completion %", type: "Number",       required: false },
          { label: "Owner",        type: "Lookup",       required: false },
        ]},
      { name: "Sprint", color: "#2563EB", description: "Agile sprints and iterations",
        fields: [
          { label: "Sprint Name",  type: "Single-Line",  required: true  },
          { label: "Project",      type: "Lookup",       required: true  },
          { label: "Start Date",   type: "Date Picker",  required: true  },
          { label: "End Date",     type: "Date Picker",  required: true  },
          { label: "Status",       type: "Drop-Down",    required: true  },
          { label: "Goals",        type: "Multi Line",   required: false },
          { label: "Velocity",     type: "Number",       required: false },
          { label: "Team Size",    type: "Number",       required: false },
        ]},
      { name: "Team Member", color: "#1D4ED8", description: "Project team members and roles",
        fields: [
          { label: "Name",         type: "Single-Line",  required: true  },
          { label: "Email",        type: "Email Address", required: true  },
          { label: "Role",         type: "Drop-Down",    required: true  },
          { label: "Department",   type: "Single-Line",  required: false },
          { label: "Skills",       type: "Multi Select", required: false },
          { label: "Availability", type: "Drop-Down",    required: false },
          { label: "Project",      type: "Lookup",       required: false },
        ]},
    ],
  },
  ecommerce: {
    suiteName: "E-Commerce Suite", prompt: "",
    objects: [
      { name: "Product", color: "var(--app-text-danger)", description: "Product catalog and inventory",
        fields: [
          { label: "Product Name", type: "Single-Line",  required: true  },
          { label: "SKU",          type: "Single-Line",  required: true  },
          { label: "Price",        type: "Currency",     required: true  },
          { label: "Stock",        type: "Number",       required: true  },
          { label: "Category",     type: "Lookup",       required: true  },
          { label: "Description",  type: "Multi Line",   required: false },
          { label: "Image",        type: "Image",        required: false },
          { label: "Status",       type: "Drop-Down",    required: true  },
        ]},
      { name: "Order", color: "var(--app-text-danger-soft)", description: "Customer orders and fulfillment",
        fields: [
          { label: "Order Number", type: "Single-Line",  required: true  },
          { label: "Customer",     type: "Lookup",       required: true  },
          { label: "Total",        type: "Currency",     required: true  },
          { label: "Status",       type: "Drop-Down",    required: true  },
          { label: "Order Date",   type: "Date & Time",  required: true  },
          { label: "Payment Method",type: "Drop-Down",   required: false },
          { label: "Shipping Addr",type: "Multi Line",   required: false },
          { label: "Notes",        type: "Multi Line",   required: false },
        ]},
      { name: "Customer", color: "#EF4444", description: "Customer profiles and history",
        fields: [
          { label: "Full Name",    type: "Single-Line",  required: true  },
          { label: "Email",        type: "Email Address", required: true  },
          { label: "Phone",        type: "Single-Line",  required: false },
          { label: "Address",      type: "Multi Line",   required: false },
          { label: "Total Spent",  type: "Currency",     required: false },
          { label: "Loyalty Tier", type: "Drop-Down",    required: false },
          { label: "Joined Date",  type: "Date Picker",  required: false },
        ]},
      { name: "Category", color: "#DC2626", description: "Product categories and taxonomy",
        fields: [
          { label: "Name",         type: "Single-Line",  required: true  },
          { label: "Slug",         type: "Single-Line",  required: true  },
          { label: "Parent",       type: "Lookup",       required: false },
          { label: "Description",  type: "Multi Line",   required: false },
          { label: "Image",        type: "Image",        required: false },
          { label: "Sort Order",   type: "Number",       required: false },
          { label: "Status",       type: "Drop-Down",    required: true  },
        ]},
      { name: "Review", color: "#B91C1C", description: "Product reviews and ratings",
        fields: [
          { label: "Product",      type: "Lookup",       required: true  },
          { label: "Customer",     type: "Lookup",       required: true  },
          { label: "Rating",       type: "Number",       required: true  },
          { label: "Title",        type: "Single-Line",  required: false },
          { label: "Comment",      type: "Multi Line",   required: false },
          { label: "Date",         type: "Date Picker",  required: true  },
          { label: "Status",       type: "Drop-Down",    required: true  },
          { label: "Verified",     type: "Drop-Down",    required: false },
        ]},
    ],
  },
  it: {
    suiteName: "IT Service Suite", prompt: "",
    objects: [
      { name: "Asset", color: "#C084FC", description: "IT assets and equipment",
        fields: [
          { label: "Asset Name",   type: "Single-Line",  required: true  },
          { label: "Asset Type",   type: "Drop-Down",    required: true  },
          { label: "Serial No.",   type: "Single-Line",  required: false },
          { label: "Assigned To",  type: "Lookup",       required: false },
          { label: "Status",       type: "Drop-Down",    required: true  },
          { label: "Purchase Date",type: "Date Picker",  required: false },
          { label: "Value",        type: "Currency",     required: false },
          { label: "Location",     type: "Single-Line",  required: false },
        ]},
      { name: "Ticket", color: "#E879F9", description: "Support tickets and issues",
        fields: [
          { label: "Title",        type: "Single-Line",  required: true  },
          { label: "Reporter",     type: "Lookup",       required: true  },
          { label: "Priority",     type: "Drop-Down",    required: true  },
          { label: "Status",       type: "Drop-Down",    required: true  },
          { label: "Category",     type: "Drop-Down",    required: false },
          { label: "Assigned To",  type: "Lookup",       required: false },
          { label: "Description",  type: "Multi Line",   required: false },
          { label: "Resolution",   type: "Multi Line",   required: false },
        ]},
      { name: "Service Request", color: "#A855F7", description: "IT service requests",
        fields: [
          { label: "Request Type", type: "Drop-Down",    required: true  },
          { label: "Requester",    type: "Lookup",       required: true  },
          { label: "Status",       type: "Drop-Down",    required: true  },
          { label: "Due Date",     type: "Date Picker",  required: false },
          { label: "Assigned To",  type: "Lookup",       required: false },
          { label: "Priority",     type: "Drop-Down",    required: true  },
          { label: "Details",      type: "Multi Line",   required: false },
        ]},
      { name: "Config Item", color: "#9333EA", description: "Configuration items and CIs",
        fields: [
          { label: "Name",         type: "Single-Line",  required: true  },
          { label: "CI Type",      type: "Drop-Down",    required: true  },
          { label: "Version",      type: "Single-Line",  required: false },
          { label: "Environment",  type: "Drop-Down",    required: false },
          { label: "Owner",        type: "Lookup",       required: false },
          { label: "Status",       type: "Drop-Down",    required: true  },
          { label: "Description",  type: "Multi Line",   required: false },
        ]},
      { name: "Incident", color: "#7C3AED", description: "Incidents and outages",
        fields: [
          { label: "Title",        type: "Single-Line",  required: true  },
          { label: "Severity",     type: "Drop-Down",    required: true  },
          { label: "Status",       type: "Drop-Down",    required: true  },
          { label: "Assigned To",  type: "Lookup",       required: false },
          { label: "Occurred At",  type: "Date & Time",  required: false },
          { label: "Root Cause",   type: "Multi Line",   required: false },
          { label: "Resolution",   type: "Multi Line",   required: false },
          { label: "Impact",       type: "Drop-Down",    required: true  },
        ]},
    ],
  },
};

function inferSuite(prompt: string): GenSuite {
  const p = prompt.toLowerCase();
  if (p.match(/crm|lead|sales|pipeline|deal|opportunit/)) return { ...SUITES.crm, prompt };
  if (p.match(/hr|employee|staff|payroll|leave|attend|human resource/)) return { ...SUITES.hr, prompt };
  if (p.match(/financ|invoice|billing|payment|budget|expense|account/)) return { ...SUITES.finance, prompt };
  if (p.match(/project|task|sprint|agile|todo|milestone|roadmap/)) return { ...SUITES.project, prompt };
  if (p.match(/ecomm|store|product|order|shop|cart|inventory|customer/)) return { ...SUITES.ecommerce, prompt };
  if (p.match(/it service|ticket|asset|incident|helpdesk|support|itil/)) return { ...SUITES.it, prompt };

  // Generic fallback: derive 5 object names from the prompt
  const words = prompt.split(/\s+/).filter(w => w.length > 3);
  const base = words[0] ? words[0].charAt(0).toUpperCase() + words[0].slice(1) : "Record";
  const suite: GenSuite = {
    suiteName: `${base} Suite`, prompt,
    objects: [
      { name: base, color: "var(--app-accent-light)", description: `Primary ${base} records`,
        fields: [
          { label: "Name",          type: "Single-Line",  required: true  },
          { label: "Status",        type: "Drop-Down",    required: true  },
          { label: "Created Date",  type: "Date Picker",  required: false },
          { label: "Owner",         type: "Lookup",       required: false },
          { label: "Priority",      type: "Drop-Down",    required: true  },
          { label: "Description",   type: "Multi Line",   required: false },
          { label: "Tags",          type: "Multi Select", required: false },
        ]},
      { name: `${base} Category`, color: "var(--app-text-accent-muted)", description: "Categories and classifications",
        fields: [
          { label: "Category Name", type: "Single-Line",  required: true  },
          { label: "Code",          type: "Single-Line",  required: false },
          { label: "Parent",        type: "Lookup",       required: false },
          { label: "Status",        type: "Drop-Down",    required: true  },
          { label: "Sort Order",    type: "Number",       required: false },
          { label: "Description",   type: "Multi Line",   required: false },
          { label: "Tags",          type: "Multi Select", required: false },
        ]},
      { name: `${base} Log`, color: "var(--app-accent)", description: "Activity log and history",
        fields: [
          { label: "Title",         type: "Single-Line",  required: true  },
          { label: "Type",          type: "Drop-Down",    required: true  },
          { label: "Date",          type: "Date & Time",  required: true  },
          { label: "Performed By",  type: "Lookup",       required: false },
          { label: "Status",        type: "Drop-Down",    required: false },
          { label: "Notes",         type: "Multi Line",   required: false },
          { label: "Reference",     type: "Single-Line",  required: false },
          { label: "Attachments",   type: "Image",        required: false },
        ]},
      { name: `${base} Report`, color: "#4F46E5", description: "Summary reports and analytics",
        fields: [
          { label: "Report Name",   type: "Single-Line",  required: true  },
          { label: "Period",        type: "Single-Line",  required: false },
          { label: "Generated On",  type: "Date Picker",  required: false },
          { label: "Status",        type: "Drop-Down",    required: true  },
          { label: "Total Count",   type: "Number",       required: false },
          { label: "Summary",       type: "Multi Line",   required: false },
          { label: "Generated By",  type: "Lookup",       required: false },
        ]},
      { name: `${base} User`, color: "#C7D2FE", description: "Users and participants",
        fields: [
          { label: "Full Name",     type: "Single-Line",  required: true  },
          { label: "Email",         type: "Email Address", required: true  },
          { label: "Role",          type: "Drop-Down",    required: true  },
          { label: "Status",        type: "Drop-Down",    required: true  },
          { label: "Joined Date",   type: "Date Picker",  required: false },
          { label: "Department",    type: "Single-Line",  required: false },
          { label: "Notes",         type: "Multi Line",   required: false },
        ]},
    ],
  };
  return suite;
}

// ─── MAIN COMPONENT ────────────────────────────────────────────────────────────
export function CreateObjectAIPanel({
  onClose,
  onObjectCreated,
  onPreviewChange,
  existingApiNames = [],
}: {
  onClose: () => void;
  onObjectCreated?: (obj: any) => void;
  onPreviewChange?: (nodes: PanelPreviewNode[], edges: PanelPreviewEdge[]) => void;
  existingApiNames?: string[];
}) {
  const onPreviewChangeRef = useRef(onPreviewChange);
  useEffect(() => { onPreviewChangeRef.current = onPreviewChange; });

  const [prompt, setPrompt] = useState("");
  const [phase, setPhase] = useState<"input" | "clarifying" | "generating" | "review" | "deploy">("input");
  const [suite, setSuite] = useState<GenSuite | null>(null);
  const [revealed, setRevealed] = useState<{ obj: number; field: number }>({ obj: 0, field: -1 });
  const [editedObjects, setEditedObjects] = useState<GenObject[]>([]);
  const [selectedObj, setSelectedObj] = useState(0);
  const [selectedFieldIdx, setSelectedFieldIdx] = useState<number | null>(null);
  const [success, setSuccess] = useState(false);
  const [deploying, setDeploying] = useState(false);
  const [chatLog, setChatLog] = useState<ChatEntry[]>([]);
  const [changeDraft, setChangeDraft] = useState("");
  const [changeBusy, setChangeBusy] = useState(false);
  const [versionNum, setVersionNum] = useState(0);
  const [questionsPending, setQuestionsPending] = useState(false);
  const [pendingQuestions, setPendingQuestions] = useState<ClarifyingQuestion[]>([]);
  const [questionIndex, setQuestionIndex] = useState(0);

  const totalFields = editedObjects.reduce((sum, o) => sum + o.fields.length, 0);
  const relationCount = useMemo(() => buildSuiteObjEdges(editedObjects).length, [editedObjects]);

  const nameCollisions = useMemo(() => {
    const used = new Set(existingApiNames.map(n => n.toLowerCase()));
    const hits: string[] = [];
    editedObjects.forEach(o => {
      const key = o.name.trim().toLowerCase();
      if (key && used.has(key)) hits.push(o.name.trim());
    });
    return hits;
  }, [editedObjects, existingApiNames]);

  const headerTitle = suite?.suiteName?.trim() || "Create with AI";
  const headerSub =
    phase === "input" ? "Describe a business domain"
      : phase === "clarifying" ? "Clarifying your needs…"
        : phase === "generating" ? "Creating your plan…"
          : phase === "review" ? `${editedObjects.length} objects · ${totalFields} fields`
            : "Build this plan to your graph";

  // Escape / back navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (phase === "generating" || phase === "clarifying" || success || deploying) return;
      if (phase === "deploy") { setPhase("review"); return; }
      if (phase === "review") { setPhase("input"); onPreviewChangeRef.current?.([], []); return; }
      onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, success, deploying, onClose]);

  // Clarifying — think, then ask 4 questions before creating the plan
  useEffect(() => {
    if (phase !== "clarifying" || !suite) return;
    setRevealed({ obj: -1, field: -1 });
    onPreviewChangeRef.current?.([], []);

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const THINKING_MS = 4200;

    timer = setTimeout(() => {
      if (cancelled) return;
      const questions = buildClarifyingQuestions(suite).slice(0, 4);
      const first = questions[0];
      setPendingQuestions(questions);
      setQuestionIndex(0);
      setQuestionsPending(true);
      setChatLog(prev => {
        const closed = prev.map(entry => (
          entry.kind === "assistant" && entry.working
            ? {
                ...entry,
                working: false,
                duration: "Thought for a few seconds",
              }
            : entry
        ));
        const next: ChatEntry[] = [
          ...closed,
          {
            id: uid("doubt"),
            kind: "assistant",
            tone: "title",
            text: [
              "I have a few doubts before drafting",
              "Answer these so the object plan matches how you actually work.",
            ].join("\n"),
          },
        ];
        if (first) {
          next.push({
            id: uid("q"),
            kind: "assistant",
            tone: "title",
            text: first.prompt,
            question: first,
            questionStep: 1,
            questionTotal: questions.length,
          });
        }
        return next;
      });
    }, THINKING_MS);

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [phase, suite]);

  // Generation tick — create the plan only after questions are answered
  useEffect(() => {
    if (phase !== "generating" || !suite) return;
    setRevealed({ obj: -1, field: -1 });

    const allTicks: Array<{ obj: number; field: number }> = [];
    suite.objects.forEach((obj, oi) => {
      allTicks.push({ obj: oi, field: -1 });
      obj.fields.forEach((_, fi) => allTicks.push({ obj: oi, field: fi }));
    });

    let i = -1;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const OBJECT_PAUSE_MS = 720;
    const FIELD_PAUSE_MS = 380;
    const FINISH_HOLD_MS = 700;
    const progressId = uid("plan");

    const schedule = (delay: number, fn: () => void) => {
      timer = setTimeout(() => {
        if (cancelled) return;
        fn();
      }, delay);
    };

    const appendPlanLog = (line: string, workingText?: string) => {
      setChatLog(prev => {
        const withoutProgress = prev.filter(e => e.id !== progressId);
        const next: ChatEntry[] = [
          ...withoutProgress,
          { id: uid("log"), kind: "assistant", text: line, tone: "log" },
        ];
        if (workingText) {
          next.push({
            id: progressId,
            kind: "assistant",
            text: workingText,
            working: true,
            tone: "body",
          });
        }
        return next;
      });
    };

    const advance = () => {
      i++;
      if (i < allTicks.length) {
        const tick = allTicks[i];
        setRevealed(tick);
        const obj = suite.objects[tick.obj];
        if (obj && tick.field < 0) {
          appendPlanLog(
            buildObjectPlanLogLine(obj, 0),
            `Creating your plan · ${obj.name}`,
          );
        } else if (obj && tick.field === obj.fields.length - 1) {
          appendPlanLog(
            buildObjectPlanLogLine(obj, obj.fields.length),
            tick.obj < suite.objects.length - 1
              ? `Creating your plan · ${suite.objects[tick.obj + 1]?.name ?? "next"}`
              : "Creating your plan · wrapping up",
          );
        } else if (obj && tick.field >= 0) {
          setChatLog(prev => prev.map(entry => (
            entry.id === progressId
              ? {
                  ...entry,
                  text: `Creating your plan · ${obj.name}`,
                  working: true,
                }
              : entry
          )));
        }
        schedule(tick.field < 0 ? OBJECT_PAUSE_MS : FIELD_PAUSE_MS, advance);
      } else {
        setRevealed(allTicks[allTicks.length - 1]);
        schedule(FINISH_HOLD_MS, () => {
          const enriched = enrichLookupRelations(
            suite.objects.map(o => ({ ...o, fields: o.fields.map(f => ({ ...f })) })),
          );
          const fieldTotal = enriched.reduce((sum, o) => sum + o.fields.length, 0);
          setEditedObjects(enriched);
          setSelectedObj(0);
          setSelectedFieldIdx(null);
          setChatLog(prev => {
            const withoutProgress = prev.filter(e => e.id !== progressId);
            return [
              ...withoutProgress,
              {
                id: uid("done"),
                kind: "assistant",
                duration: "Planned for a few seconds",
                tone: "title",
                text: [
                  "Plan ready",
                  `Drafted ${enriched.length} objects and ${fieldTotal} fields for ${suite.suiteName}.`,
                  "Review the structure on the graph, ask for changes, or hit Build when you’re ready.",
                ].join("\n"),
              },
            ];
          });
          setPhase("review");
        });
      }
    };

    setChatLog(prev => [
      ...prev,
      {
        id: progressId,
        kind: "assistant",
        text: "Creating your plan from your answers…",
        working: true,
        tone: "body",
      },
    ]);
    schedule(OBJECT_PAUSE_MS, advance);

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [phase, suite]);

  // Live graph preview
  useEffect(() => {
    const cb = onPreviewChangeRef.current;
    if (!cb) return;
    if (phase === "input" || phase === "clarifying" || !suite) {
      cb([], []);
      return;
    }

    const nodes: PanelPreviewNode[] = [];
    const edges: PanelPreviewEdge[] = [];
    const objects = phase === "generating" ? suite.objects : editedObjects;
    const N = Math.max(objects.length, 1);
    const CX = 55, CY = 12, CZ = 18, R = 42;

    objects.forEach((obj, oi) => {
      const isRevealed = phase !== "generating"
        || revealed.obj > oi
        || (revealed.obj === oi && revealed.field >= -1);
      if (!isRevealed) return;

      const angle = (oi / N) * Math.PI * 2;
      const ox = CX + R * Math.cos(angle);
      const oz = CZ + R * Math.sin(angle);
      const objId = `__ai_obj${oi}__`;
      (nodes as Array<PanelPreviewNode & { x3d?: number; y3d?: number; z3d?: number }>).push({
        id: objId, type: "object", label: obj.name, isPreview: true, x3d: ox, y3d: CY, z3d: oz,
      });

      const visibleFields = phase === "generating"
        ? (revealed.obj > oi ? obj.fields : obj.fields.slice(0, Math.max(0, revealed.field + 1)))
        : obj.fields;

      const FR = 20;
      visibleFields.forEach((f, fi) => {
        const fAngle = (fi / Math.max(obj.fields.length, 1)) * Math.PI * 2;
        const fid = `__ai_f${oi}_${fi}__`;
        (nodes as Array<PanelPreviewNode & { x3d?: number; y3d?: number; z3d?: number }>).push({
          id: fid, type: "field", label: f.label, fieldType: wizardFieldToGraph(f.type),
          required: f.required, parentId: objId, isPreview: true,
          x3d: ox + FR * Math.cos(fAngle),
          y3d: CY + (fi % 2 === 0 ? 5 : -5),
          z3d: oz + FR * Math.sin(fAngle),
        });
        edges.push({ id: `__ai_e${oi}_${fi}__`, from: objId, to: fid, type: "obj-field" });
      });
    });

    if (phase !== "generating") {
      buildSuiteObjEdges(objects).forEach((e, i) => {
        edges.push({ id: `__ai_rel_${i}__`, from: e.from, to: e.to, type: "obj-obj" });
      });
    }

    cb(nodes, edges);
  }, [phase, revealed, editedObjects, suite]);

  useEffect(() => () => { onPreviewChangeRef.current?.([], []); }, []);

  const handleGenerate = useCallback(() => {
    if (!prompt.trim()) return;
    const text = prompt.trim();
    const s = inferSuite(text);
    setSuite(s);
    setVersionNum(1);
    setQuestionsPending(false);
    setPendingQuestions([]);
    setQuestionIndex(0);
    setEditedObjects([]);
    setRevealed({ obj: -1, field: -1 });
    setChangeDraft("");
    setChangeBusy(false);
    setChatLog([
      { id: uid("user"), kind: "user", text },
      {
        id: uid("asst"),
        kind: "assistant",
        text: buildThinkingMessage(s.suiteName),
        working: true,
        tone: "title",
      },
    ]);
    setPhase("clarifying");
  }, [prompt]);

  const handleSelectQuestionOption = useCallback((entryId: string, option: string) => {
    if (!questionsPending || changeBusy || phase !== "clarifying") return;

    setChatLog(prev => [
      ...prev.map(entry => (
        entry.id === entryId
          ? { ...entry, selectedOption: option }
          : entry
      )),
      { id: uid("user"), kind: "user", text: option },
    ]);

    const nextIndex = questionIndex + 1;
    if (nextIndex < pendingQuestions.length) {
      const nextQ = pendingQuestions[nextIndex];
      setQuestionIndex(nextIndex);
      window.setTimeout(() => {
        setChatLog(prev => [
          ...prev,
          {
            id: uid("q"),
            kind: "assistant",
            tone: "title",
            text: nextQ.prompt,
            question: nextQ,
            questionStep: nextIndex + 1,
            questionTotal: pendingQuestions.length,
          },
        ]);
      }, 280);
      return;
    }

    setQuestionsPending(false);
    setPendingQuestions([]);
    setChangeBusy(true);

    const understandId = uid("understood");
    const thinkId = uid("think");

    // 1) Acknowledge that answers were understood
    setChatLog(prev => [
      ...prev,
      {
        id: understandId,
        kind: "assistant",
        tone: "title",
        duration: "Understood your inputs",
        text: [
          "Got it — I’ve locked in your answers",
          "I’m matching them to the objects, fields, and relationships this suite needs.",
        ].join("\n"),
      },
    ]);

    // 2) Show thinking, then 3) move into planning
    window.setTimeout(() => {
      setChatLog(prev => [
        ...prev,
        {
          id: thinkId,
          kind: "assistant",
          tone: "title",
          text: [
            "Thinking through the structure",
            "Checking which objects come first, how they connect, and what belongs in v1…",
          ].join("\n"),
          working: true,
        },
      ]);

      window.setTimeout(() => {
        setChatLog(prev => prev.map(entry => (
          entry.id === thinkId
            ? {
                ...entry,
                working: false,
                duration: "Thought for a few seconds",
                text: [
                  "Plan sketched",
                  "Next I’ll draft the objects and fields from that plan.",
                ].join("\n"),
              }
            : entry
        )));
        setChangeBusy(false);
        setPhase("generating");
      }, 2800);
    }, 900);
  }, [questionsPending, changeBusy, phase, questionIndex, pendingQuestions]);

  const handleAskForChanges = useCallback(() => {
    if (!changeDraft.trim() || changeBusy || phase === "generating" || phase === "clarifying") return;
    if (questionsPending) return;
    const text = changeDraft.trim();
    setChangeDraft("");
    setChangeBusy(true);
    const nextVersion = versionNum + 1;
    setVersionNum(nextVersion);
    const workingId = uid("asst");

    setChatLog(prev => [
      ...prev,
      { id: uid("user"), kind: "user", text },
      { id: workingId, kind: "assistant", text: "Updating your plan…", working: true, tone: "title" },
    ]);
    window.setTimeout(() => {
      setEditedObjects(prev => {
        const result = applyChangePrompt(prev, text);
        setChatLog(log => log.map(entry => (
          entry.id === workingId
            ? {
                ...entry,
                working: false,
                duration: "Planned for a few seconds",
                text: result.summary,
                tone: "title",
              }
            : entry
        )));
        setChangeBusy(false);
        setSelectedFieldIdx(null);
        return result.objects;
      });
    }, 850);
  }, [changeDraft, changeBusy, phase, versionNum, questionsPending]);

  const updateObject = useCallback((oi: number, patch: Partial<GenObject>) => {
    setEditedObjects(prev => prev.map((o, i) => (i === oi ? { ...o, ...patch } : o)));
  }, []);

  const updateField = useCallback((oi: number, fi: number, patch: Partial<GenField>) => {
    setEditedObjects(prev => {
      const next = prev.map((o, i) => {
        if (i !== oi) return o;
        return {
          ...o,
          fields: o.fields.map((f, j) => (j === fi ? { ...f, ...patch } : f)),
        };
      });
      return enrichLookupRelations(next);
    });
  }, []);

  const removeField = useCallback((oi: number, fi: number) => {
    setEditedObjects(prev => enrichLookupRelations(prev.map((o, i) => (
      i === oi ? { ...o, fields: o.fields.filter((_, j) => j !== fi) } : o
    ))));
  }, []);

  const addField = useCallback((oi: number) => {
    setEditedObjects(prev => prev.map((o, i) => {
      if (i !== oi) return o;
      return {
        ...o,
        fields: [...o.fields, { label: "New Field", type: "Single-Line", required: false }],
      };
    }));
  }, []);

  const removeObject = useCallback((oi: number) => {
    setEditedObjects(prev => {
      if (prev.length <= 1) return prev;
      const next = enrichLookupRelations(prev.filter((_, i) => i !== oi));
      setSelectedObj(s => Math.min(s, next.length - 1));
      return next;
    });
  }, []);

  const handleDeploy = useCallback(() => {
    if (!suite || editedObjects.length === 0 || deploying) return;
    setDeploying(true);
    const N = editedObjects.length;
    const idToName = (id: string) => {
      const match = /^__ai_obj(\d+)__$/.exec(id);
      if (!match) return null;
      const idx = Number(match[1]);
      return editedObjects[idx]?.name.trim() || null;
    };
    const objEdges = buildSuiteObjEdges(editedObjects)
      .map(e => {
        const from = idToName(e.from);
        const to = idToName(e.to);
        return from && to ? { from, to } : null;
      })
      .filter((e): e is { from: string; to: string } => Boolean(e));

    onObjectCreated?.({
      isTemplate: true,
      templateId: `ai_${Date.now()}`,
      objects: editedObjects.map((o, oi) => {
        const angle = (oi / N) * Math.PI * 2;
        return {
          name: o.name.trim() || `Object ${oi + 1}`,
          description: o.description,
          objectType: "Normal",
          x3d: 55 + 42 * Math.cos(angle),
          y3d: 12,
          z3d: 18 + 42 * Math.sin(angle),
          fields: o.fields.map((f, fi) => ({
            label: f.label.trim() || `Field ${fi + 1}`,
            type: wizardFieldToGraph(f.type, fi === 0),
            fieldType: wizardFieldToGraph(f.type, fi === 0),
            required: f.required,
            isPrimary: fi === 0,
          })),
        };
      }),
      objEdges,
    });
    setSuccess(true);
    setTimeout(onClose, 1800);
  }, [suite, editedObjects, onObjectCreated, onClose, deploying]);

  const objectsReady = editedObjects.length > 0
    && editedObjects.every(o => o.name.trim() && o.fields.length > 0);
  const canContinueReview = objectsReady && phase === "review";
  const canDeploy = objectsReady && phase === "deploy" && nameCollisions.length === 0 && !deploying;

  // ── Success ──────────────────────────────────────────────────────────────────
  if (success) {
    return (
      <div className="fixed inset-0 z-[70] flex items-center justify-center" style={{ background: "var(--app-shell-bg-overlay)", backdropFilter: "blur(6px)" }}>
        <style>{`@keyframes popInAi{from{transform:scale(0.92);opacity:0}to{transform:scale(1);opacity:1}}`}</style>
        <div
          className="flex flex-col items-center gap-3 text-center"
          style={{
            animation: "popInAi 0.28s cubic-bezier(0.22, 1, 0.36, 1)",
            padding: "36px 44px",
            borderRadius: 16,
            background: "var(--app-shell-bg-elevated)",
            border: "1px solid var(--app-border)",
            boxShadow: "var(--app-shell-shadow-lg)",
            maxWidth: 420,
          }}
        >
          <div style={{
            width: 64, height: 64, borderRadius: "50%",
            background: "var(--app-text-success)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <Check size={28} strokeWidth={2} style={{ color: "var(--app-text-on-accent)" }} />
          </div>
          <div style={{ color: "var(--app-text-primary)", fontSize: 20, fontWeight: 700 }}>Suite Deployed!</div>
          <div style={{ color: "var(--app-text-muted)", fontSize: 13, fontWeight: 500, lineHeight: 1.45 }}>
            {editedObjects.length} objects · {totalFields} fields
            {relationCount > 0 ? ` · ${relationCount} relationships` : ""}
          </div>
          <div style={{ color: "var(--app-text-muted)", fontSize: 13, fontWeight: 500 }}>
            Connecting nodes to your graph…
          </div>
        </div>
      </div>
    );
  }

  // ── Step 1: Describe ─────────────────────────────────────────────────────────
  if (phase === "input") {
    const canGenerate = Boolean(prompt.trim());

    return (
      <>
        <style>{`
          @keyframes wizFade{from{opacity:0}to{opacity:1}}
          @keyframes aiStrokeSpin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
          .ai-prompt-shell{overflow:hidden}
          .ai-composer-input{
            width:100%;
            border:none;
            outline:none;
            resize:none;
            background:transparent;
            color:var(--app-text-primary);
            font-size:14px;
            line-height:1.55;
            font-family:inherit;
            padding:14px 16px 8px;
            box-sizing:border-box;
            min-height:72px;
            max-height:96px;
          }
          .ai-composer-input::placeholder{color:var(--app-text-subtle)}
          @media (prefers-reduced-motion: reduce) {
            .ai-stroke-spin { animation: none !important; }
          }
        `}</style>
        <div
          className="fixed inset-0 z-[60] flex flex-col font-sans"
          style={{
            background: "color-mix(in srgb, var(--app-shell-bg-elevated) 42%, transparent)",
            backdropFilter: "blur(6px)",
            WebkitBackdropFilter: "blur(6px)",
            animation: "wizFade 0.22s ease",
          }}
        >
          <AiShellHeader
            title="Create with AI"
            subtitle="Describe · generate · refine"
            onBack={onClose}
            backLabel="Close"
            right={null}
          />

          <div className="flex flex-1 min-h-0 items-start justify-center overflow-hidden">
            <main
              className="flex-1 min-w-0 min-h-0 flex justify-center"
              style={{ padding: "24px clamp(16px, 4vw, 56px)", overflow: "hidden" }}
            >
              <div
                className="ai-prompt-card ai-prompt-shell"
                style={{
                  position: "relative",
                  maxWidth: 640,
                  width: "100%",
                  margin: "0 auto",
                  borderRadius: 16,
                  padding: 1.5,
                  boxSizing: "border-box",
                  boxShadow: "0 0 14px color-mix(in srgb, var(--app-accent) 18%, transparent), 0 0 18px rgba(6, 182, 212, 0.16), 0 0 20px rgba(96, 165, 250, 0.18)",
                  alignSelf: "flex-start",
                }}
              >
                <span
                  aria-hidden
                  className="ai-stroke-spin"
                  style={{
                    position: "absolute",
                    width: "200%",
                    height: "200%",
                    top: "-50%",
                    left: "-50%",
                    background: AI_STROKE_CONIC,
                    animation: "aiStrokeSpin 2.4s linear infinite",
                  }}
                />
                <div style={{
                  position: "relative",
                  zIndex: 1,
                  borderRadius: 14.5,
                  padding: "22px clamp(18px, 2.5vw, 28px)",
                  background: "var(--app-shell-bg-elevated)",
                  boxSizing: "border-box",
                }}>
                  <div style={{ marginBottom: 16 }}>
                    <div style={{ color: "var(--app-text-primary)", fontSize: 18, fontWeight: 650, marginBottom: 6 }}>
                      Generate objects with AI
                    </div>
                    <div style={{ color: "var(--app-text-muted)", fontSize: 13, lineHeight: 1.45 }}>
                      Describe your domain in plain language. AI drafts a related object suite with fields — then you refine it live on the graph before deploy.
                    </div>
                  </div>

                  <div style={{ marginBottom: 14 }}>
                    <label style={FIELD_LABEL} htmlFor="ai-prompt">
                      What objects should AI build for you? <span style={{ color: "var(--app-text-danger)" }}>*</span>
                    </label>
                    <div
                      style={{
                        borderRadius: 18,
                        border: "1px solid var(--app-border-strong)",
                        background: "var(--app-shell-bg-input)",
                        boxShadow: "var(--app-search-shadow)",
                        overflow: "visible",
                      }}
                    >
                      <textarea
                        id="ai-prompt"
                        className="ai-composer-input"
                        value={prompt}
                        onChange={e => setPrompt(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && canGenerate) {
                            e.preventDefault();
                            handleGenerate();
                          }
                        }}
                        autoFocus
                        rows={3}
                        placeholder="e.g. A CRM app to manage sales leads, deals, and customer accounts…"
                      />
                      <div
                        className="flex items-center justify-between gap-3"
                        style={{ padding: "6px 10px 10px 10px" }}
                      >
                        <div className="flex items-center gap-2">
                          <AiComposerAddContextButton
                            onClick={() => {
                              const el = document.getElementById("ai-prompt") as HTMLTextAreaElement | null;
                              el?.focus();
                              document.getElementById("ai-quick-starts")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
                            }}
                          />
                        </div>
                        <AiComposerSendButton
                          onClick={handleGenerate}
                          active={canGenerate}
                        />
                      </div>
                    </div>
                    <div style={{ color: "var(--app-text-subtle)", fontSize: 11, marginTop: 8 }}>
                      Press Ctrl/⌘ + Enter to generate
                    </div>
                  </div>

                  <div id="ai-quick-starts">
                    <div style={{ ...FIELD_LABEL, marginBottom: 8 }}>Quick starts</div>
                    <div className="flex flex-wrap gap-2">
                      {QUICK_STARTS.map(item => {
                        const active = prompt === item.prompt;
                        return (
                          <button
                            key={item.label}
                            type="button"
                            onClick={() => setPrompt(item.prompt)}
                            style={{
                              height: 30,
                              padding: "0 11px",
                              borderRadius: 8,
                              border: `1px solid ${active ? "var(--app-border-accent)" : "var(--app-border)"}`,
                              background: active
                                ? "color-mix(in srgb, var(--app-accent) 12%, transparent)"
                                : "var(--app-shell-bg-subtle)",
                              color: active ? "var(--app-text-primary)" : "var(--app-text-secondary)",
                              fontSize: 12,
                              fontWeight: 550,
                              cursor: "pointer",
                              fontFamily: "inherit",
                            }}
                          >
                            {item.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </main>
          </div>
        </div>
      </>
    );
  }

  // ── Clarifying + generating transition ───────────────────────────────────────
  if ((phase === "clarifying" || phase === "generating") && suite) {
    const clarifying = phase === "clarifying";
    const thinking = revealed.obj < 0;
    const currentObj = clarifying || thinking ? undefined : suite.objects[revealed.obj];
    const fieldsShownOnCurrent = clarifying || thinking || revealed.field < 0 ? 0 : revealed.field + 1;
    const generatedCount = clarifying || thinking
      ? 0
      : suite.objects.slice(0, revealed.obj).reduce((sum, o) => sum + o.fields.length, 0)
        + fieldsShownOnCurrent;
    const totalFieldCount = suite.objects.reduce((sum, o) => sum + o.fields.length, 0);
    const tickIndex = clarifying || thinking
      ? -1
      : suite.objects.slice(0, revealed.obj).reduce((sum, o) => sum + 1 + o.fields.length, 0)
        + (revealed.field < 0 ? 0 : revealed.field + 1);
    const totalTicks = suite.objects.reduce((sum, o) => sum + 1 + o.fields.length, 0);
    const progress = clarifying
      ? Math.min(100, Math.round(((questionIndex + (questionsPending ? 0 : 1)) / 4) * 100))
      : thinking
        ? 2
        : Math.min(100, Math.round(((tickIndex + 1) / Math.max(totalTicks, 1)) * 100));
    const fieldsToShow = !currentObj
      ? []
      : (revealed.field < 0 ? [] : currentObj.fields.slice(0, revealed.field + 1));
    const statusLabel = clarifying
      ? (questionsPending ? `Question ${Math.min(questionIndex + 1, 4)} of 4` : "Understanding your needs…")
      : thinking
        ? "Creating object structure…"
        : revealed.field < 0
          ? `Creating object · ${currentObj?.name ?? "…"}`
          : `Adding field · ${currentObj?.fields[revealed.field]?.label ?? "…"}`;
    const leftPanelW = AI_CHAT_W;
    const rightPanelW = 300;

    return (
      <>
        <style>{`
          @keyframes wizFade{from{opacity:0}to{opacity:1}}
          @keyframes aiPulse{0%,100%{opacity:0.45}50%{opacity:1}}
          @keyframes fieldIn{from{transform:translateY(6px);opacity:0}to{transform:translateY(0);opacity:1}}
          @keyframes dropIn{from{transform:translateX(-50%) translateY(-8px);opacity:0}to{transform:translateX(-50%) translateY(0);opacity:1}}
          .ai-side-scroll::-webkit-scrollbar,.ai-card-scroll::-webkit-scrollbar,.ai-chat-scroll::-webkit-scrollbar{width:6px}
          .ai-side-scroll::-webkit-scrollbar-thumb,.ai-card-scroll::-webkit-scrollbar-thumb,.ai-chat-scroll::-webkit-scrollbar-thumb{background:var(--app-scrollbar-thumb);border-radius:999px}
        `}</style>
        <div className="fixed inset-0 z-[60] flex flex-col font-sans pointer-events-none" style={{ animation: "wizFade 0.18s ease" }}>
          <div className="pointer-events-auto">
            <AiShellHeader
              title={suite.suiteName}
              subtitle={statusLabel}
              onBack={() => {}}
              backLabel="Close"
              backDisabled
              right={(
                <div className="flex items-center gap-3">
                  <span style={{ color: "var(--app-text-muted)", fontSize: 12 }}>
                    {clarifying
                      ? `${Math.min(questionIndex + (questionsPending ? 0 : 1), 4)}/4 answered`
                      : `${generatedCount}/${totalFieldCount} fields`}
                  </span>
                  <div style={{
                    width: 120, height: 4, borderRadius: 999, overflow: "hidden",
                    background: "var(--app-border-subtle)",
                  }}>
                    <div style={{
                      height: "100%", width: "100%", borderRadius: 999,
                      background: "var(--app-accent)",
                      transform: `scaleX(${Math.max(progress, 3) / 100})`,
                      transformOrigin: "left center",
                      transition: "transform 0.35s ease",
                    }} />
                  </div>
                </div>
              )}
            />
          </div>

          <AiChatSidebar
            entries={chatLog}
            changeDraft={changeDraft}
            onChangeDraft={setChangeDraft}
            onSubmitChange={handleAskForChanges}
            changeBusy={changeBusy}
            askDisabled={!clarifying || !questionsPending}
            inputPlaceholder={
              clarifying
                ? (questionsPending ? "Pick an option above to continue…" : "Understanding…")
                : "Creating your plan…"
            }
            onSelectQuestionOption={handleSelectQuestionOption}
          />

          {/* CENTER — floating field card over live graph (after answers) */}
          {clarifying && (
            <div
              className="pointer-events-none fixed z-[61] flex flex-col items-center justify-center"
              style={{
                left: `calc(${leftPanelW}px + (100vw - ${leftPanelW + rightPanelW}px) / 2)`,
                top: 72,
                bottom: 24,
                transform: "translateX(-50%)",
                width: `min(420px, calc(100vw - ${leftPanelW + rightPanelW + 32}px))`,
                minWidth: 280,
                borderRadius: 16,
                background: "var(--app-shell-bg-floating-soft)",
                border: "1px solid var(--app-border)",
                boxShadow: "var(--app-wizard-floating-shadow)",
                backdropFilter: "blur(5px) saturate(1.02)",
                WebkitBackdropFilter: "blur(5px) saturate(1.02)",
                padding: 24,
                textAlign: "center",
              }}
            >
              <div style={{ color: "var(--app-text-primary)", fontSize: 14, fontWeight: 650, marginBottom: 8 }}>
                Plan paused for questions
              </div>
              <div style={{ color: "var(--app-text-muted)", fontSize: 12.5, lineHeight: 1.5 }}>
                Answer the clarifying questions in chat. The object structure will start building here once your needs are clear.
              </div>
            </div>
          )}

          {currentObj && (
            <div
              className="pointer-events-auto fixed z-[61] flex flex-col"
              style={{
                left: `calc(${leftPanelW}px + (100vw - ${leftPanelW + rightPanelW}px) / 2)`,
                top: 72,
                bottom: 24,
                transform: "translateX(-50%)",
                width: `min(420px, calc(100vw - ${leftPanelW + rightPanelW + 32}px))`,
                minWidth: 280,
                borderRadius: 16,
                background: "var(--app-shell-bg-floating-soft)",
                border: "1px solid var(--app-border)",
                boxShadow: "var(--app-wizard-floating-shadow)",
                backdropFilter: "blur(5px) saturate(1.02)",
                WebkitBackdropFilter: "blur(5px) saturate(1.02)",
                overflow: "hidden",
                animation: "dropIn 0.28s ease",
              }}
            >
              <div className="flex items-center gap-2 px-4 py-3 shrink-0" style={{ borderBottom: "1px solid var(--app-border-subtle)" }}>
                <div style={{
                  width: 8, height: 8, borderRadius: "50%", background: currentObj.color,
                  boxShadow: `0 0 8px ${currentObj.color}`,
                }} />
                <span style={{
                  color: "var(--app-text-primary)", fontSize: 13, fontWeight: 600, flex: 1,
                  overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                }}>
                  {currentObj.name}
                </span>
                <div className="flex items-center gap-1.5">
                  <div style={{ width: 5, height: 5, borderRadius: "50%", background: "var(--app-accent)", boxShadow: "0 0 5px var(--app-accent)" }} />
                  <span style={{ color: "var(--app-accent)", fontSize: 10, fontWeight: 600 }}>LIVE IN GRAPH</span>
                </div>
              </div>

              <div
                className="ai-card-scroll flex-1 overflow-y-auto px-3 py-2"
                ref={el => { if (el) el.scrollTop = el.scrollHeight; }}
              >
                {fieldsToShow.length === 0 ? (
                  <div className="flex items-center gap-2 px-2 py-4" style={{ color: "var(--app-text-muted)", fontSize: 12 }}>
                    <div style={{
                      width: 6, height: 6, borderRadius: "50%", background: "var(--app-accent)",
                      animation: "aiPulse 1s ease-in-out infinite",
                    }} />
                    Preparing fields for {currentObj.name}…
                  </div>
                ) : fieldsToShow.map((f, fi) => {
                  const Icon = FT_ICON[f.type] ?? Type;
                  const color = FT_COLOR[f.type] ?? "var(--app-text-secondary)";
                  const isLatest = fi === revealed.field;
                  return (
                    <div
                      key={fi}
                      className="flex items-center gap-2.5 px-2 py-2.5"
                      style={{
                        borderBottom: "1px solid var(--app-border-subtle)",
                        animation: isLatest ? "fieldIn 0.32s ease" : undefined,
                        background: isLatest ? "color-mix(in srgb, var(--app-accent) 10%, transparent)" : "transparent",
                        borderRadius: 8,
                      }}
                    >
                      <div style={{
                        width: 28, height: 28, borderRadius: 7, flexShrink: 0,
                        background: `color-mix(in srgb, ${color} 14%, transparent)`,
                        display: "flex", alignItems: "center", justifyContent: "center",
                      }}>
                        <Icon size={12} style={{ color }} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div style={{ color: "var(--app-text-primary)", fontSize: 13, fontWeight: isLatest ? 600 : 500 }}>
                          {f.label}
                        </div>
                        <div style={{ color: "var(--app-text-muted)", fontSize: 11 }}>{f.type}</div>
                      </div>
                      {f.required ? (
                        <span style={{ fontSize: 9, fontWeight: 700, color: "var(--app-accent-light)" }}>REQ</span>
                      ) : (
                        <span style={{ fontSize: 9, fontWeight: 700, color: "var(--app-text-disabled)" }}>OPT</span>
                      )}
                    </div>
                  );
                })}
                {revealed.field >= 0 && revealed.field < currentObj.fields.length - 1 && (
                  <div className="flex items-center gap-2 px-2 py-2" style={{ color: "var(--app-text-muted)", fontSize: 12 }}>
                    <div style={{
                      width: 6, height: 6, borderRadius: "50%", background: "var(--app-accent)",
                      animation: "aiPulse 0.9s ease-in-out infinite",
                    }} />
                    Adding next field…
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between px-4 py-2.5 shrink-0" style={{ borderTop: "1px solid var(--app-border)" }}>
                <span style={{ color: "var(--app-text-muted)", fontSize: 10 }}>
                  {fieldsToShow.length}/{currentObj.fields.length} fields
                </span>
                <span style={{ color: "var(--app-text-subtle)", fontSize: 10 }}>
                  Object {revealed.obj + 1}/{suite.objects.length}
                </span>
              </div>
            </div>
          )}

          {/* RIGHT — object details (Build Manually–style properties) */}
          <div
            className="pointer-events-auto fixed z-[60] flex flex-col"
            style={{
              right: 0, top: 56, bottom: 0, width: rightPanelW,
              background: "color-mix(in srgb, var(--app-wizard-sidebar-bg) 90%, transparent)",
              borderLeft: "1px solid var(--app-border)",
              backdropFilter: "blur(14px)",
              WebkitBackdropFilter: "blur(14px)",
            }}
          >
            <div className="px-4 py-3" style={{ borderBottom: "1px solid var(--app-border)" }}>
              <div style={{ color: "var(--app-text-secondary)", fontSize: 10, fontWeight: 650, letterSpacing: "0.08em" }}>
                OBJECT DETAILS
              </div>
            </div>
            <div className="ai-side-scroll flex-1 overflow-y-auto px-4 py-4">
              {currentObj ? (
                <>
                  <div style={{ marginBottom: 16 }}>
                    <div style={FIELD_LABEL}>Object name</div>
                    <div style={{ color: "var(--app-text-primary)", fontSize: 14, fontWeight: 600 }}>{currentObj.name}</div>
                  </div>
                  <div style={{ marginBottom: 16 }}>
                    <div style={FIELD_LABEL}>Description</div>
                    <div style={{ color: "var(--app-text-muted)", fontSize: 12, lineHeight: 1.45 }}>
                      {currentObj.description || "—"}
                    </div>
                  </div>
                  <div style={{ marginBottom: 16 }}>
                    <div style={FIELD_LABEL}>Object type</div>
                    <div style={{ color: "var(--app-text-primary)", fontSize: 12 }}>Normal</div>
                  </div>
                  <div style={{ marginBottom: 16 }}>
                    <div style={FIELD_LABEL}>Status</div>
                    <div className="flex items-center gap-2">
                      <div style={{
                        width: 6, height: 6, borderRadius: "50%", background: "var(--app-accent)",
                        animation: "aiPulse 1s ease-in-out infinite",
                      }} />
                      <span style={{ color: "var(--app-accent)", fontSize: 12, fontWeight: 600 }}>Planning</span>
                    </div>
                  </div>
                  <div style={{ marginBottom: 8 }}>
                    <div style={FIELD_LABEL}>Fields so far</div>
                  </div>
                  {fieldsToShow.length === 0 ? (
                    <div style={{ color: "var(--app-text-subtle)", fontSize: 12 }}>No fields yet</div>
                  ) : fieldsToShow.map((f, fi) => (
                    <div
                      key={fi}
                      className="flex items-center justify-between py-1.5"
                      style={{ borderBottom: "1px solid var(--app-border-subtle)" }}
                    >
                      <span style={{ color: "var(--app-text-primary)", fontSize: 12 }}>{f.label}</span>
                      <span style={{ color: "var(--app-text-subtle)", fontSize: 11 }}>{f.type}</span>
                    </div>
                  ))}
                </>
              ) : (
                <div style={{ color: "var(--app-text-muted)", fontSize: 12 }}>
                  {clarifying
                    ? "Waiting for your answers in chat…"
                    : thinking
                      ? "Creating object structure…"
                      : "Waiting for first object…"}
                </div>
              )}
            </div>
          </div>
        </div>
      </>
    );
  }

  // ── Step 2: Review model ─────────────────────────────────────────────────────
  if (phase === "review") {
    const active = editedObjects[selectedObj] ?? editedObjects[0];
    const selectedField = selectedFieldIdx != null ? active?.fields[selectedFieldIdx] : null;
    const leftPanelW = AI_CHAT_W;
    const rightPanelW = 360;

    return (
      <>
        <style>{`
          @keyframes wizFade{from{opacity:0}to{opacity:1}}
          @keyframes aiPulse{0%,100%{opacity:0.45}50%{opacity:1}}
          .ai-side-scroll::-webkit-scrollbar,.ai-card-scroll::-webkit-scrollbar,.ai-props-scroll::-webkit-scrollbar,.ai-chat-scroll::-webkit-scrollbar{width:6px}
          .ai-side-scroll::-webkit-scrollbar-thumb,.ai-card-scroll::-webkit-scrollbar-thumb,.ai-props-scroll::-webkit-scrollbar-thumb,.ai-chat-scroll::-webkit-scrollbar-thumb{background:var(--app-scrollbar-thumb);border-radius:999px}
        `}</style>
        <div className="fixed inset-0 z-[60] flex flex-col font-sans pointer-events-none" style={{ animation: "wizFade 0.18s ease" }}>
          <div className="pointer-events-auto">
            <AiShellHeader
              title={headerTitle}
              subtitle={headerSub}
              onBack={() => { setPhase("input"); }}
              right={(
                <button
                  type="button"
                  onClick={() => canContinueReview && setPhase("deploy")}
                  disabled={!canContinueReview}
                  style={{
                    ...BTN_PRIMARY,
                    flexShrink: 0,
                    ...(!canContinueReview ? {
                      background: "var(--app-border-subtle)",
                      color: "var(--app-text-subtle)",
                      boxShadow: "none",
                      cursor: "not-allowed",
                    } : {}),
                  }}
                >
                  Build
                </button>
              )}
            />
          </div>

          <AiChatSidebar
            entries={chatLog}
            changeDraft={changeDraft}
            onChangeDraft={setChangeDraft}
            onSubmitChange={handleAskForChanges}
            changeBusy={changeBusy}
            inputPlaceholder={
              questionsPending
                ? "Pick an option above to continue…"
                : "Ask for changes"
            }
            onSelectQuestionOption={handleSelectQuestionOption}
          />

          {/* CENTER — wizard floating field card */}
          {active && (
            <div
              className="pointer-events-auto fixed z-[61] flex flex-col"
              style={{
                left: `calc(${leftPanelW}px + (100vw - ${leftPanelW + rightPanelW}px) / 2)`,
                top: 72,
                bottom: 24,
                transform: "translateX(-50%)",
                width: `min(440px, calc(100vw - ${leftPanelW + rightPanelW + 32}px))`,
                minWidth: 280,
                borderRadius: 16,
                background: "var(--app-shell-bg-floating-soft)",
                border: "1px solid var(--app-border)",
                boxShadow: "var(--app-wizard-floating-shadow)",
                backdropFilter: "blur(5px) saturate(1.02)",
                WebkitBackdropFilter: "blur(5px) saturate(1.02)",
                overflow: "hidden",
              }}
            >
              <div className="shrink-0" style={{ borderBottom: "1px solid var(--app-border-subtle)" }}>
                <div className="flex items-center gap-2 px-4 py-3">
                  <span style={{
                    color: "var(--app-text-primary)", fontSize: 13, fontWeight: 650, flex: 1,
                    overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                  }}>
                    {suiteThemeHeading(suite?.suiteName || headerTitle)}
                  </span>
                  {editedObjects.length > 1 && (
                    <button
                      type="button"
                      title="Remove object"
                      onClick={() => { removeObject(selectedObj); setSelectedFieldIdx(null); }}
                      style={{ ...BTN_GHOST, color: "var(--app-text-subtle)", padding: 4 }}
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-1.5 px-3 pb-3 overflow-x-auto" style={{ scrollbarWidth: "none" }}>
                  {editedObjects.map((obj, oi) => {
                    const on = selectedObj === oi;
                    return (
                      <button
                        key={oi}
                        type="button"
                        onClick={() => { setSelectedObj(oi); setSelectedFieldIdx(null); }}
                        style={{
                          height: 28,
                          padding: "0 11px",
                          borderRadius: 999,
                          border: on
                            ? "1px solid color-mix(in srgb, var(--app-graph-object) 45%, var(--app-border))"
                            : "1px solid var(--app-border)",
                          background: on
                            ? "color-mix(in srgb, var(--app-graph-object) 8%, var(--app-shell-bg-elevated))"
                            : "transparent",
                          color: on ? "var(--app-text-primary)" : "var(--app-text-muted)",
                          fontSize: 12,
                          fontWeight: on ? 600 : 500,
                          cursor: "pointer",
                          fontFamily: "inherit",
                          whiteSpace: "nowrap",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 7,
                        }}
                      >
                        <span style={{
                          width: 6,
                          height: 6,
                          borderRadius: "50%",
                          background: OBJECT_DOT,
                          opacity: on ? 1 : 0.55,
                          flexShrink: 0,
                        }} />
                        {obj.name || `Object ${oi + 1}`}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="ai-card-scroll flex-1 overflow-y-auto" style={{ scrollbarWidth: "thin" }}>
                {active.fields.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10 gap-2 mx-4 my-3 rounded-xl"
                    style={{ border: "1.5px dashed var(--app-border)", color: "var(--app-text-muted)" }}>
                    <Plus size={16} style={{ opacity: 0.75 }} />
                    <span style={{ fontSize: 12, fontWeight: 500 }}>Add fields to this object</span>
                  </div>
                ) : active.fields.map((f, fi) => {
                  const Icon = FT_ICON[f.type] ?? Type;
                  const color = FT_COLOR[f.type] ?? "var(--app-text-secondary)";
                  const isSelected = selectedFieldIdx === fi;
                  return (
                    <div
                      key={fi}
                      className="flex items-center gap-2 px-3 py-2 group cursor-pointer"
                      style={{
                        background: isSelected ? "var(--app-shell-bg-accent)" : "transparent",
                        borderLeft: isSelected ? "2px solid var(--app-accent)" : "2px solid transparent",
                        transition: "all 0.12s",
                      }}
                      onClick={() => setSelectedFieldIdx(fi)}
                      onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = "var(--app-shell-bg-hover)"; }}
                      onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background = "transparent"; }}
                    >
                      <div style={{
                        width: 22, height: 22, borderRadius: 5, flexShrink: 0,
                        background: `color-mix(in srgb, ${color} 16%, transparent)`,
                        border: `1px solid color-mix(in srgb, ${color} 32%, transparent)`,
                        display: "flex", alignItems: "center", justifyContent: "center",
                      }}>
                        <Icon size={11} style={{ color }} strokeWidth={2.25} />
                      </div>
                      <span style={{
                        color: "var(--app-text-primary)", fontSize: 13, flex: 1, minWidth: 0,
                        overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                      }}>
                        {f.label || "Untitled"}
                      </span>
                      <span style={{ color: "var(--app-text-muted)", fontSize: 10, flexShrink: 0 }}>{f.type}</span>
                      {f.required && (
                        <span style={{ fontSize: 10, fontWeight: 700, color: "var(--app-text-danger)", flexShrink: 0 }}>REQ</span>
                      )}
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          removeField(selectedObj, fi);
                          setSelectedFieldIdx(prev => {
                            if (prev == null) return null;
                            if (prev === fi) return null;
                            if (prev > fi) return prev - 1;
                            return prev;
                          });
                        }}
                        style={{ ...BTN_GHOST, padding: 2, color: "var(--app-text-subtle)", opacity: 0.7 }}
                        aria-label="Remove field"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  );
                })}
                {active.fields.length > 0 && (
                  <div className="flex items-center gap-2 px-4 py-2.5 cursor-default"
                    style={{ borderTop: "1px solid var(--app-border-subtle)", color: "var(--app-text-muted)" }}>
                    <Plus size={12} />
                    <span style={{ fontSize: 11, fontWeight: 500 }}>Select a field to edit details on the right</span>
                  </div>
                )}
              </div>

              <div style={{ borderTop: "1px solid var(--app-border-subtle)", background: "rgba(99,102,241,0.04)" }}>
                <div className="flex items-center justify-between px-4 py-2">
                  <div className="flex items-center gap-2">
                    <div style={{ width: 5, height: 5, borderRadius: "50%", background: "var(--app-accent)", boxShadow: "0 0 5px var(--app-accent)" }} />
                    <span style={{ color: "var(--app-accent)", fontSize: 10, fontWeight: 600 }}>LIVE IN GRAPH</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={() => { addField(selectedObj); setSelectedFieldIdx(active.fields.length); }} style={{ ...BTN_GHOST, height: "auto", padding: 0, fontSize: 10, fontWeight: 600, color: "var(--app-accent-light)" }}>
                      Add field
                    </button>
                    <span style={{ color: "var(--app-text-muted)", fontSize: 10 }}>
                      {active.fields.length} fields
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* RIGHT — object / field properties (ObjectPropertiesPanel look) */}
          <div
            className="pointer-events-auto fixed z-[60] flex flex-col"
            style={{
              right: 0, top: 56, bottom: 0, width: rightPanelW,
              background: "var(--app-shell-bg-panel)",
              borderLeft: "1px solid var(--app-border)",
              backdropFilter: "blur(20px)",
              WebkitBackdropFilter: "blur(20px)",
              overflow: "hidden",
            }}
          >
            {active && (
              <>
                <div className="shrink-0 px-5 pb-4" style={{ paddingTop: 17, borderBottom: "1px solid var(--app-border)" }}>
                  <div className="flex items-center justify-between" style={{ marginBottom: 4 }}>
                    <span style={{
                      color: selectedField ? "var(--app-accent-light)" : active.color,
                      fontSize: 10, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase",
                    }}>
                      {selectedField ? "FIELD" : "OBJECT"}
                    </span>
                    {selectedField && (
                      <button type="button" onClick={() => setSelectedFieldIdx(null)} style={{ ...BTN_GHOST, fontSize: 11, color: "var(--app-text-muted)" }}>
                        View object
                      </button>
                    )}
                  </div>
                  {selectedField ? (
                    <>
                      <h2 style={{ color: "var(--app-text-primary)", fontSize: 16, fontWeight: 600, margin: "0 0 2px" }}>
                        {selectedField.label || "Untitled"}
                      </h2>
                      <p style={{ margin: 0, fontSize: 13, color: "var(--app-text-primary)" }}>
                        {selectedField.type} field in{" "}
                        <span style={{ color: "var(--app-accent-light)" }}>{active.name}</span>
                      </p>
                    </>
                  ) : (
                    <>
                      <h2 style={{ color: "var(--app-text-primary)", fontSize: 16, fontWeight: 600, margin: "0 0 2px" }}>
                        {active.name.trim() || `Object ${selectedObj + 1}`}
                      </h2>
                      {active.description ? (
                        <p style={{ margin: 0, color: "var(--app-text-muted)", fontSize: 12, fontWeight: 500, lineHeight: 1.45 }}>
                          {active.description}
                        </p>
                      ) : null}
                    </>
                  )}
                </div>

                <div className="ai-props-scroll flex-1 overflow-y-auto px-5 py-4" style={{ minHeight: 0 }}>
                  {selectedField && selectedFieldIdx != null ? (
                    <>
                      <div style={{ marginBottom: 16 }}>
                        <div style={META_LABEL}>Field label</div>
                        <input
                          value={selectedField.label}
                          onChange={e => updateField(selectedObj, selectedFieldIdx, { label: e.target.value })}
                          style={INPUT}
                        />
                      </div>
                      <div style={{ marginBottom: 16 }}>
                        <div style={META_LABEL}>Field type</div>
                        <select
                          value={selectedField.type}
                          onChange={e => updateField(selectedObj, selectedFieldIdx, { type: e.target.value })}
                          style={{ ...INPUT, color: "var(--app-text-secondary)" }}
                        >
                          {EDITABLE_FIELD_TYPES.map(t => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                          {!EDITABLE_FIELD_TYPES.includes(selectedField.type as typeof EDITABLE_FIELD_TYPES[number]) && (
                            <option value={selectedField.type}>{selectedField.type}</option>
                          )}
                        </select>
                      </div>
                      <div style={{ marginBottom: 16 }}>
                        <div style={META_LABEL}>Required</div>
                        <button
                          type="button"
                          onClick={() => updateField(selectedObj, selectedFieldIdx, { required: !selectedField.required })}
                          style={{
                            height: 32, padding: "0 12px", borderRadius: 8,
                            border: "1px solid var(--app-border)",
                            background: selectedField.required ? "var(--app-shell-bg-accent)" : "transparent",
                            color: selectedField.required ? "var(--app-accent-light)" : "var(--app-text-muted)",
                            fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit",
                          }}
                        >
                          {selectedField.required ? "Required" : "Optional"}
                        </button>
                      </div>
                      {selectedField.relatedObjectId && (
                        <div style={{ marginBottom: 8 }}>
                          <div style={META_LABEL}>Related object</div>
                          <div style={{ color: "var(--app-text-primary)", fontSize: 12 }}>
                            {editedObjects.find((_, i) => `__ai_obj${i}__` === selectedField.relatedObjectId)?.name ?? "Related object"}
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="mb-5 grid grid-cols-2 gap-3">
                        {[
                          ["Object Type", "Custom Object"],
                          ["Status", "Draft"],
                          ["Fields", String(active.fields.length)],
                          ["Suite", `${editedObjects.length} objects`],
                        ].map(([k, v]) => (
                          <div key={k}>
                            <div style={META_LABEL}>{k}</div>
                            <div style={{ color: "var(--app-text-primary)", fontSize: 12 }}>{v}</div>
                          </div>
                        ))}
                      </div>

                      <div style={{ marginBottom: 16 }}>
                        <div style={META_LABEL}>Object name</div>
                        <input
                          value={active.name}
                          onChange={e => updateObject(selectedObj, { name: e.target.value })}
                          style={INPUT}
                        />
                      </div>
                      <div style={{ marginBottom: 20 }}>
                        <div style={META_LABEL}>Description</div>
                        <textarea
                          value={active.description}
                          onChange={e => updateObject(selectedObj, { description: e.target.value })}
                          rows={3}
                          style={{ ...INPUT, resize: "none", lineHeight: 1.45 }}
                        />
                      </div>

                      <div className="mb-2 flex items-center gap-2" style={{ marginBottom: 10 }}>
                        <div style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--app-accent-light)" }} />
                        <span style={{ color: "var(--app-text-muted)", fontSize: 10, letterSpacing: "0.08em", fontWeight: 700 }}>
                          FIELDS
                        </span>
                        <span style={{ color: "var(--app-text-subtle)", fontSize: 10 }}>{active.fields.length}</span>
                      </div>
                      {active.fields.map((f, fi) => (
                        <button
                          key={fi}
                          type="button"
                          onClick={() => setSelectedFieldIdx(fi)}
                          className="w-full flex items-center gap-2 px-2 py-1.5 mb-0.5 text-left"
                          style={{
                            border: "none",
                            borderRadius: 8,
                            background: "transparent",
                            cursor: "pointer",
                            fontFamily: "inherit",
                          }}
                          onMouseEnter={e => { e.currentTarget.style.background = "var(--app-shell-bg-hover)"; }}
                          onMouseLeave={e => { e.currentTarget.style.background = "transparent"; }}
                        >
                          <div style={{ width: 6, height: 6, borderRadius: "50%", background: FT_COLOR[f.type] ?? "var(--app-text-muted)", flexShrink: 0 }} />
                          <span className="flex-1 truncate" style={{ color: "var(--app-text-primary)", fontSize: 12 }}>{f.label}</span>
                          <span style={{ color: "var(--app-text-muted)", fontSize: 11 }}>{f.type}</span>
                          {f.required && (
                            <span style={{ fontSize: 10, fontWeight: 700, color: "var(--app-text-danger)" }}>REQ</span>
                          )}
                        </button>
                      ))}
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </>
    );
  }

  // ── Step 3: Deploy ───────────────────────────────────────────────────────────
  return (
    <>
      <style>{`
        @keyframes wizFade{from{opacity:0}to{opacity:1}}
        .ai-form-scroll::-webkit-scrollbar{width:6px}
        .ai-form-scroll::-webkit-scrollbar-thumb{background:var(--app-scrollbar-thumb);border-radius:999px}
      `}</style>
      <div
        className="fixed inset-0 z-[60] flex flex-col font-sans"
        style={{
          background: "color-mix(in srgb, var(--app-shell-bg-elevated) 86%, transparent)",
          backdropFilter: "blur(8px)",
          WebkitBackdropFilter: "blur(8px)",
          animation: "wizFade 0.22s ease",
        }}
      >
        <AiShellHeader
          title={headerTitle}
          subtitle={headerSub}
          onBack={() => setPhase("review")}
          right={(
            <button
              type="button"
              onClick={handleDeploy}
              disabled={!canDeploy}
              style={{ ...(canDeploy ? BTN_PRIMARY : BTN_DISABLED), flexShrink: 0 }}
            >
              <Zap size={14} /> {deploying ? "Deploying…" : "Deploy suite"}
            </button>
          )}
        />

        <div className="flex flex-1 min-h-0 justify-center">
          <main className="ai-form-scroll overflow-y-auto flex-1 min-w-0" style={{ padding: "32px clamp(24px, 5vw, 72px)" }}>
            <div style={{
              maxWidth: 720, width: "100%", margin: "0 auto",
              padding: "32px clamp(24px, 3vw, 40px)",
              borderRadius: 16,
              background: "var(--app-shell-bg-elevated)",
              border: "1px solid var(--app-border)",
              boxShadow: "var(--app-wizard-floating-shadow)",
              boxSizing: "border-box",
            }}>
              <div style={{ marginBottom: 24 }}>
                <div style={{ color: "var(--app-text-primary)", fontSize: 18, fontWeight: 650, marginBottom: 6 }}>
                  Ready to deploy
                </div>
                <div style={{ color: "var(--app-text-muted)", fontSize: 13, lineHeight: 1.5 }}>
                  Deploy adds this suite to your graph. You can refine fields and advanced settings later from the object properties panel.
                </div>
              </div>

              {nameCollisions.length > 0 && (
                <div style={{
                  marginBottom: 16, padding: "12px 14px", borderRadius: 10,
                  background: "color-mix(in srgb, var(--app-text-danger) 10%, transparent)",
                  border: "1px solid color-mix(in srgb, var(--app-text-danger) 28%, transparent)",
                  color: "var(--app-text-danger)", fontSize: 12, lineHeight: 1.45,
                }}>
                  These object names already exist on the graph: {nameCollisions.join(", ")}. Rename them in Review before deploying.
                </div>
              )}

              <div className="grid gap-3 mb-6" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
                {[
                  { label: "Objects", value: editedObjects.length },
                  { label: "Fields", value: totalFields },
                  { label: "Relationships", value: relationCount },
                ].map(stat => (
                  <div key={stat.label} style={{
                    padding: "14px 16px", borderRadius: 12,
                    background: "var(--app-shell-bg-subtle)", border: "1px solid var(--app-border-subtle)",
                  }}>
                    <div style={{ color: "var(--app-text-subtle)", fontSize: 11, marginBottom: 4 }}>{stat.label}</div>
                    <div style={{ color: "var(--app-text-primary)", fontSize: 22, fontWeight: 700 }}>{stat.value}</div>
                  </div>
                ))}
              </div>

              <div style={{ ...FIELD_LABEL, marginBottom: 10 }}>Objects in this suite</div>
              <div className="flex flex-col gap-2">
                {editedObjects.map((obj, oi) => (
                  <div
                    key={oi}
                    className="flex items-center gap-3 px-3 py-3"
                    style={{
                      borderRadius: 10,
                      border: "1px solid var(--app-border-subtle)",
                      background: "var(--app-shell-bg-subtle)",
                    }}
                  >
                    <div style={{ width: 10, height: 10, borderRadius: "50%", background: obj.color, flexShrink: 0 }} />
                    <div className="min-w-0 flex-1">
                      <div style={{ color: "var(--app-text-primary)", fontSize: 13, fontWeight: 600 }}>{obj.name}</div>
                      <div style={{ color: "var(--app-text-muted)", fontSize: 11, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {obj.description || "No description"}
                      </div>
                    </div>
                    <div style={{ color: "var(--app-text-subtle)", fontSize: 11, flexShrink: 0 }}>
                      {obj.fields.length} fields
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </main>
        </div>
      </div>
    </>
  );
}

