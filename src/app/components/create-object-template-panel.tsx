import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  ArrowLeft, ChevronDown, ChevronRight, Zap, CheckCircle2,
  Users, Briefcase, BarChart2, Layers, ShoppingCart, Monitor,
  Type, Mail, Calendar, ListFilter, Hash, DollarSign,
  Paperclip, Link2, Globe, GitBranch, AlignLeft, Lock, Clock,
} from "lucide-react";
import type { PanelPreviewNode, PanelPreviewEdge } from "./create-object-wizard";

// ─── FIELD TYPE HELPERS ────────────────────────────────────────────────────────
const FT_COLOR: Record<string, string> = {
  "Single-Line": "var(--app-text-secondary)", "Email Address": "#C084FC", "Date Picker": "#FCD34D",
  "Drop-Down": "var(--app-text-danger)", "Multi Select": "var(--app-text-danger)", "Number": "#60A5FA",
  "Currency": "#FCD34D", "Image": "var(--app-text-secondary)", "Lookup": "var(--app-accent-light)",
  "Geolocation": "#34D399", "Master Details": "var(--app-accent-light)", "Multi Line": "var(--app-text-secondary)",
  "Password": "var(--app-text-danger)", "Date & Time": "#FCD34D",
};
const FT_ICON: Record<string, React.ElementType> = {
  "Single-Line": Type, "Email Address": Mail, "Date Picker": Calendar,
  "Drop-Down": ListFilter, "Multi Select": ListFilter, "Number": Hash,
  "Currency": DollarSign, "Image": Paperclip, "Lookup": Link2,
  "Geolocation": Globe, "Master Details": GitBranch, "Multi Line": AlignLeft,
  "Password": Lock, "Date & Time": Clock,
};

// ─── TEMPLATE DATA ─────────────────────────────────────────────────────────────
interface TField { label: string; type: string; required: boolean; }
interface TObject { name: string; color: string; fields: TField[]; }
interface TObjEdge { from: string; to: string; }
interface Template {
  id: string; name: string; tagline: string; description: string;
  icon: React.ElementType; accentColor: string; badgeColor: string;
  objectCount: number; fieldCount: number;
  objects: TObject[];
  objEdges: TObjEdge[];
}

const TEMPLATES: Template[] = [
  {
    id: "crm", name: "CRM Suite", tagline: "Customer Relationship Management",
    description: "A complete CRM setup with contacts, leads, deals, accounts and activity tracking.",
    icon: Users, accentColor: "var(--app-accent-light)", badgeColor: "var(--app-accent)",
    objectCount: 5, fieldCount: 34,
    objects: [
      { name: "Contact", color: "var(--app-accent-light)", fields: [
        { label: "First Name", type: "Single-Line", required: true },
        { label: "Last Name", type: "Single-Line", required: true },
        { label: "Email", type: "Email Address", required: true },
        { label: "Phone", type: "Single-Line", required: false },
        { label: "Company", type: "Single-Line", required: false },
        { label: "Lead Source", type: "Drop-Down", required: false },
        { label: "Status", type: "Drop-Down", required: true },
      ]},
      { name: "Lead", color: "var(--app-text-accent-muted)", fields: [
        { label: "Title", type: "Single-Line", required: true },
        { label: "Owner", type: "Lookup", required: false },
        { label: "Value", type: "Currency", required: false },
        { label: "Status", type: "Drop-Down", required: true },
        { label: "Close Date", type: "Date Picker", required: false },
        { label: "Priority", type: "Drop-Down", required: false },
        { label: "Notes", type: "Multi Line", required: false },
      ]},
      { name: "Deal", color: "var(--app-accent)", fields: [
        { label: "Deal Name", type: "Single-Line", required: true },
        { label: "Amount", type: "Currency", required: true },
        { label: "Stage", type: "Drop-Down", required: true },
        { label: "Close Date", type: "Date Picker", required: false },
        { label: "Probability", type: "Number", required: false },
      ]},
      { name: "Account", color: "#4F46E5", fields: [
        { label: "Company Name", type: "Single-Line", required: true },
        { label: "Industry", type: "Drop-Down", required: false },
        { label: "Website", type: "Single-Line", required: false },
        { label: "Annual Revenue", type: "Currency", required: false },
        { label: "Employee Count", type: "Number", required: false },
      ]},
      { name: "Activity", color: "#C7D2FE", fields: [
        { label: "Type", type: "Drop-Down", required: true },
        { label: "Subject", type: "Single-Line", required: true },
        { label: "Due Date", type: "Date & Time", required: false },
        { label: "Status", type: "Drop-Down", required: true },
        { label: "Notes", type: "Multi Line", required: false },
      ]},
    ],
    objEdges: [
      { from: "Contact", to: "Lead" }, { from: "Lead", to: "Deal" },
      { from: "Deal", to: "Account" }, { from: "Contact", to: "Activity" },
    ],
  },
  {
    id: "hrms", name: "HRMS", tagline: "Human Resource Management System",
    description: "Full HR suite covering employees, departments, leave management, attendance and payroll.",
    icon: Briefcase, accentColor: "#34D399", badgeColor: "#059669",
    objectCount: 5, fieldCount: 38,
    objects: [
      { name: "Employee", color: "#34D399", fields: [
        { label: "Employee ID", type: "Single-Line", required: true },
        { label: "First Name", type: "Single-Line", required: true },
        { label: "Last Name", type: "Single-Line", required: true },
        { label: "Email", type: "Email Address", required: true },
        { label: "Job Title", type: "Single-Line", required: false },
        { label: "Hire Date", type: "Date Picker", required: true },
        { label: "Salary", type: "Currency", required: false },
      ]},
      { name: "Department", color: "#6EE7B7", fields: [
        { label: "Department Name", type: "Single-Line", required: true },
        { label: "Manager", type: "Lookup", required: false },
        { label: "Budget", type: "Currency", required: false },
        { label: "Location", type: "Single-Line", required: false },
        { label: "Head Count", type: "Number", required: false },
      ]},
      { name: "Leave Request", color: "#10B981", fields: [
        { label: "Employee", type: "Lookup", required: true },
        { label: "Leave Type", type: "Drop-Down", required: true },
        { label: "Start Date", type: "Date Picker", required: true },
        { label: "End Date", type: "Date Picker", required: true },
        { label: "Status", type: "Drop-Down", required: true },
        { label: "Reason", type: "Multi Line", required: false },
      ]},
      { name: "Attendance", color: "#059669", fields: [
        { label: "Employee", type: "Lookup", required: true },
        { label: "Date", type: "Date Picker", required: true },
        { label: "Check In", type: "Date & Time", required: false },
        { label: "Check Out", type: "Date & Time", required: false },
        { label: "Hours Worked", type: "Number", required: false },
        { label: "Status", type: "Drop-Down", required: true },
      ]},
      { name: "Payroll", color: "#047857", fields: [
        { label: "Employee", type: "Lookup", required: true },
        { label: "Pay Period", type: "Single-Line", required: true },
        { label: "Basic Salary", type: "Currency", required: true },
        { label: "Allowances", type: "Currency", required: false },
        { label: "Deductions", type: "Currency", required: false },
        { label: "Net Pay", type: "Currency", required: true },
      ]},
    ],
    objEdges: [
      { from: "Employee", to: "Department" }, { from: "Employee", to: "Leave Request" },
      { from: "Employee", to: "Attendance" }, { from: "Employee", to: "Payroll" },
    ],
  },
  {
    id: "finance", name: "Finance", tagline: "Financial Management System",
    description: "Track invoices, payments, expenses and budgets across departments.",
    icon: BarChart2, accentColor: "#FCD34D", badgeColor: "#D97706",
    objectCount: 5, fieldCount: 30,
    objects: [
      { name: "Invoice", color: "#FCD34D", fields: [
        { label: "Invoice No.", type: "Single-Line", required: true },
        { label: "Client", type: "Lookup", required: true },
        { label: "Amount", type: "Currency", required: true },
        { label: "Issue Date", type: "Date Picker", required: true },
        { label: "Due Date", type: "Date Picker", required: true },
        { label: "Status", type: "Drop-Down", required: true },
        { label: "Notes", type: "Multi Line", required: false },
      ]},
      { name: "Payment", color: "#F59E0B", fields: [
        { label: "Invoice", type: "Lookup", required: true },
        { label: "Amount", type: "Currency", required: true },
        { label: "Payment Date", type: "Date Picker", required: true },
        { label: "Method", type: "Drop-Down", required: true },
        { label: "Reference", type: "Single-Line", required: false },
      ]},
      { name: "Expense", color: "#D97706", fields: [
        { label: "Category", type: "Drop-Down", required: true },
        { label: "Amount", type: "Currency", required: true },
        { label: "Date", type: "Date Picker", required: true },
        { label: "Approved By", type: "Lookup", required: false },
        { label: "Notes", type: "Multi Line", required: false },
      ]},
      { name: "Budget", color: "#B45309", fields: [
        { label: "Department", type: "Lookup", required: true },
        { label: "Period", type: "Single-Line", required: true },
        { label: "Total Amount", type: "Currency", required: true },
        { label: "Spent", type: "Currency", required: false },
        { label: "Remaining", type: "Currency", required: false },
      ]},
      { name: "Account", color: "#92400E", fields: [
        { label: "Account Name", type: "Single-Line", required: true },
        { label: "Account Type", type: "Drop-Down", required: true },
        { label: "Balance", type: "Currency", required: false },
        { label: "Currency", type: "Drop-Down", required: true },
      ]},
    ],
    objEdges: [
      { from: "Invoice", to: "Payment" }, { from: "Expense", to: "Budget" },
      { from: "Budget", to: "Account" },
    ],
  },
  {
    id: "pm", name: "Project Mgmt", tagline: "Project Management Suite",
    description: "Complete PM toolkit with projects, tasks, sprints, milestones and team members.",
    icon: Layers, accentColor: "#60A5FA", badgeColor: "#2563EB",
    objectCount: 5, fieldCount: 33,
    objects: [
      { name: "Project", color: "#60A5FA", fields: [
        { label: "Project Name", type: "Single-Line", required: true },
        { label: "Description", type: "Multi Line", required: false },
        { label: "Start Date", type: "Date Picker", required: false },
        { label: "End Date", type: "Date Picker", required: false },
        { label: "Status", type: "Drop-Down", required: true },
        { label: "Manager", type: "Lookup", required: false },
      ]},
      { name: "Task", color: "#93C5FD", fields: [
        { label: "Title", type: "Single-Line", required: true },
        { label: "Project", type: "Lookup", required: true },
        { label: "Assignee", type: "Lookup", required: false },
        { label: "Due Date", type: "Date & Time", required: false },
        { label: "Priority", type: "Drop-Down", required: true },
        { label: "Status", type: "Drop-Down", required: true },
        { label: "Description", type: "Multi Line", required: false },
      ]},
      { name: "Milestone", color: "#3B82F6", fields: [
        { label: "Name", type: "Single-Line", required: true },
        { label: "Project", type: "Lookup", required: true },
        { label: "Due Date", type: "Date Picker", required: true },
        { label: "Status", type: "Drop-Down", required: true },
      ]},
      { name: "Sprint", color: "#2563EB", fields: [
        { label: "Sprint Name", type: "Single-Line", required: true },
        { label: "Project", type: "Lookup", required: true },
        { label: "Start Date", type: "Date Picker", required: true },
        { label: "End Date", type: "Date Picker", required: true },
        { label: "Goals", type: "Multi Line", required: false },
        { label: "Status", type: "Drop-Down", required: true },
      ]},
      { name: "Team Member", color: "#1D4ED8", fields: [
        { label: "Name", type: "Single-Line", required: true },
        { label: "Role", type: "Drop-Down", required: true },
        { label: "Email", type: "Email Address", required: true },
        { label: "Department", type: "Single-Line", required: false },
        { label: "Skills", type: "Multi Select", required: false },
      ]},
    ],
    objEdges: [
      { from: "Project", to: "Task" }, { from: "Project", to: "Milestone" },
      { from: "Project", to: "Sprint" }, { from: "Task", to: "Team Member" },
    ],
  },
  {
    id: "ecommerce", name: "E-Commerce", tagline: "Online Store Management",
    description: "Full e-commerce schema covering products, orders, customers, categories and reviews.",
    icon: ShoppingCart, accentColor: "var(--app-text-danger)", badgeColor: "#DC2626",
    objectCount: 5, fieldCount: 31,
    objects: [
      { name: "Product", color: "var(--app-text-danger)", fields: [
        { label: "Product Name", type: "Single-Line", required: true },
        { label: "SKU", type: "Single-Line", required: true },
        { label: "Price", type: "Currency", required: true },
        { label: "Stock", type: "Number", required: true },
        { label: "Category", type: "Lookup", required: true },
        { label: "Description", type: "Multi Line", required: false },
        { label: "Image", type: "Image", required: false },
      ]},
      { name: "Order", color: "var(--app-text-danger-soft)", fields: [
        { label: "Order Number", type: "Single-Line", required: true },
        { label: "Customer", type: "Lookup", required: true },
        { label: "Total", type: "Currency", required: true },
        { label: "Status", type: "Drop-Down", required: true },
        { label: "Order Date", type: "Date & Time", required: true },
        { label: "Payment Method", type: "Drop-Down", required: false },
      ]},
      { name: "Customer", color: "#EF4444", fields: [
        { label: "Full Name", type: "Single-Line", required: true },
        { label: "Email", type: "Email Address", required: true },
        { label: "Phone", type: "Single-Line", required: false },
        { label: "Address", type: "Multi Line", required: false },
        { label: "Total Spend", type: "Currency", required: false },
      ]},
      { name: "Category", color: "#DC2626", fields: [
        { label: "Name", type: "Single-Line", required: true },
        { label: "Parent Category", type: "Lookup", required: false },
        { label: "Description", type: "Multi Line", required: false },
      ]},
      { name: "Review", color: "#B91C1C", fields: [
        { label: "Product", type: "Lookup", required: true },
        { label: "Customer", type: "Lookup", required: true },
        { label: "Rating", type: "Number", required: true },
        { label: "Comment", type: "Multi Line", required: false },
        { label: "Date", type: "Date Picker", required: true },
      ]},
    ],
    objEdges: [
      { from: "Customer", to: "Order" }, { from: "Order", to: "Product" },
      { from: "Product", to: "Category" }, { from: "Customer", to: "Review" },
    ],
  },
  {
    id: "it", name: "IT Service", tagline: "IT Asset & Service Management",
    description: "Manage IT assets, tickets, service requests, configurations and incidents.",
    icon: Monitor, accentColor: "#C084FC", badgeColor: "#9333EA",
    objectCount: 5, fieldCount: 29,
    objects: [
      { name: "Asset", color: "#C084FC", fields: [
        { label: "Asset Name", type: "Single-Line", required: true },
        { label: "Asset Type", type: "Drop-Down", required: true },
        { label: "Serial Number", type: "Single-Line", required: false },
        { label: "Assigned To", type: "Lookup", required: false },
        { label: "Status", type: "Drop-Down", required: true },
        { label: "Purchase Date", type: "Date Picker", required: false },
      ]},
      { name: "Ticket", color: "#E879F9", fields: [
        { label: "Title", type: "Single-Line", required: true },
        { label: "Reporter", type: "Lookup", required: true },
        { label: "Priority", type: "Drop-Down", required: true },
        { label: "Status", type: "Drop-Down", required: true },
        { label: "Category", type: "Drop-Down", required: false },
        { label: "Description", type: "Multi Line", required: false },
      ]},
      { name: "Service Request", color: "#A855F7", fields: [
        { label: "Request Type", type: "Drop-Down", required: true },
        { label: "Requester", type: "Lookup", required: true },
        { label: "Status", type: "Drop-Down", required: true },
        { label: "Due Date", type: "Date Picker", required: false },
        { label: "Assigned To", type: "Lookup", required: false },
      ]},
      { name: "Configuration Item", color: "#9333EA", fields: [
        { label: "Name", type: "Single-Line", required: true },
        { label: "CI Type", type: "Drop-Down", required: true },
        { label: "Version", type: "Single-Line", required: false },
        { label: "Environment", type: "Drop-Down", required: false },
        { label: "Owner", type: "Lookup", required: false },
      ]},
      { name: "Incident", color: "#7C3AED", fields: [
        { label: "Title", type: "Single-Line", required: true },
        { label: "Severity", type: "Drop-Down", required: true },
        { label: "Status", type: "Drop-Down", required: true },
        { label: "Assigned To", type: "Lookup", required: false },
        { label: "Root Cause", type: "Multi Line", required: false },
      ]},
    ],
    objEdges: [
      { from: "Asset", to: "Ticket" }, { from: "Ticket", to: "Service Request" },
      { from: "Configuration Item", to: "Incident" }, { from: "Ticket", to: "Incident" },
    ],
  },
];

// Compute 3D positions for a template's objects in a circle
function computeTemplatePositions(template: Template): Array<{ x: number; y: number; z: number }> {
  const N = template.objects.length;
  const CX = 140, CY = 5, CZ = 100;
  const R = 60;
  return template.objects.map((_, i) => ({
    x: CX + R * Math.cos((i / N) * Math.PI * 2),
    y: CY,
    z: CZ + R * Math.sin((i / N) * Math.PI * 2),
  }));
}

function computeFieldPositions(ox: number, oy: number, oz: number, totalFields: number): Array<{ x: number; y: number; z: number }> {
  const R = 20;
  return Array.from({ length: totalFields }, (_, fi) => ({
    x: ox + R * Math.cos((fi / totalFields) * Math.PI * 2),
    y: oy + (fi % 2 === 0 ? 5 : -5),
    z: oz + R * Math.sin((fi / totalFields) * Math.PI * 2),
  }));
}

// ─── MAIN COMPONENT ────────────────────────────────────────────────────────────
export function CreateObjectTemplatePanel({ onClose, onObjectCreated, onPreviewChange, onCameraFlyTo }: {
  onClose: () => void;
  onObjectCreated?: (obj: any) => void;
  onPreviewChange?: (nodes: PanelPreviewNode[], edges: PanelPreviewEdge[]) => void;
  onCameraFlyTo?: (x: number, y: number, z: number) => void;
}) {
  const onPreviewChangeRef = useRef(onPreviewChange);
  useEffect(() => { onPreviewChangeRef.current = onPreviewChange; });

  const [selected, setSelected] = useState<Template | null>(null);
  const [expandedObj, setExpandedObj] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Emit preview nodes when template is selected
  useEffect(() => {
    const cb = onPreviewChangeRef.current;
    if (!cb) return;
    if (!selected) { cb([], []); return; }

    const nodes: PanelPreviewNode[] = [];
    const edges: PanelPreviewEdge[] = [];
    const positions = computeTemplatePositions(selected);
    const nameToId: Record<string, string> = {};

    selected.objects.forEach((obj, oi) => {
      const pos = positions[oi];
      const objId = `__tpl_${selected.id}_obj${oi}__`;
      nameToId[obj.name] = objId;

      nodes.push({
        id: objId, type: "object", label: obj.name, isPreview: true,
        x3d: pos.x, y3d: pos.y, z3d: pos.z,
      } as PanelPreviewNode & { x3d: number; y3d: number; z3d: number });

      const fieldPositions = computeFieldPositions(pos.x, pos.y, pos.z, obj.fields.length);
      obj.fields.forEach((f, fi) => {
        const fid = `__tpl_${selected.id}_obj${oi}_f${fi}__`;
        const fpos = fieldPositions[fi];
        nodes.push({
          id: fid, type: "field", label: f.label, fieldType: f.type,
          required: f.required, parentId: objId, isPreview: true,
          x3d: fpos.x, y3d: fpos.y, z3d: fpos.z,
        } as PanelPreviewNode & { x3d: number; y3d: number; z3d: number });
        edges.push({ id: `__tpl_ef_${oi}_${fi}__`, from: objId, to: fid, type: "obj-field" });
      });
    });

    // Inter-object edges
    selected.objEdges.forEach((e, i) => {
      if (nameToId[e.from] && nameToId[e.to]) {
        edges.push({ id: `__tpl_eo_${i}__`, from: nameToId[e.from], to: nameToId[e.to], type: "obj-obj" as "obj-obj" });
      }
    });

    cb(nodes, edges);

    // Fly camera to the cluster center
    onCameraFlyTo?.(140, 60, 280);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  useEffect(() => () => { onPreviewChangeRef.current?.([], []); }, []);

  const handleDeploy = useCallback(() => {
    if (!selected) return;
    setSuccess(true);
    const positions = computeTemplatePositions(selected);
    onObjectCreated?.({
      isTemplate: true,
      templateId: selected.id,
      objects: selected.objects.map((obj, oi) => ({
        name: obj.name,
        description: `${selected.name} - ${obj.name}`,
        objectType: "Normal",
        x3d: positions[oi].x, y3d: positions[oi].y, z3d: positions[oi].z,
        fields: obj.fields,
      })),
      objEdges: selected.objEdges,
    });
    setTimeout(onClose, 2000);
  }, [selected, onObjectCreated, onClose]);

  // ── Success ────────────────────────────────────────────────────────────────
  if (success) {
    return (
      <div className="fixed inset-0 z-[70] flex items-center justify-center"
        style={{ background: "var(--app-shell-bg-overlay)", backdropFilter: "blur(6px)" }}>
        <style>{`@keyframes tplPop{from{transform:scale(0.92);opacity:0}to{transform:scale(1);opacity:1}}`}</style>
        <div
          className="flex flex-col items-center gap-3 text-center"
          style={{
            animation: "tplPop 0.32s cubic-bezier(0.34,1.4,0.64,1)",
            padding: "36px 44px",
            borderRadius: 16,
            background: "var(--app-shell-bg-elevated)",
            border: "1px solid var(--app-border)",
            boxShadow: "var(--app-shell-shadow-lg)",
            maxWidth: 440,
          }}
        >
          <div style={{
            width: 64, height: 64, borderRadius: "50%",
            background: "color-mix(in srgb, var(--app-text-success) 16%, transparent)",
            border: "2px solid var(--app-text-success)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <CheckCircle2 size={30} strokeWidth={2.25} style={{ color: "var(--app-text-success)" }} />
          </div>
          <div style={{ color: "var(--app-text-primary)", fontSize: 20, fontWeight: 700 }}>Template Deployed!</div>
          <div style={{ color: "var(--app-text-secondary)", fontSize: 14, fontWeight: 500, lineHeight: 1.45 }}>
            {selected?.objectCount} objects · {selected?.fieldCount} fields added to your graph
          </div>
          <div style={{ color: "var(--app-text-muted)", fontSize: 13, fontWeight: 500 }}>Connecting all nodes…</div>
        </div>
      </div>
    );
  }

  const totalFields = selected ? selected.objects.reduce((sum, o) => sum + o.fields.length, 0) : 0;
  const SelectedIcon = selected?.icon;

  return (
    <>
      <style>{`
        @keyframes slideFromRight{from{transform:translateX(20px);opacity:0}to{transform:translateX(0);opacity:1}}
        @keyframes tplCardIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}
      `}</style>

      {/* Header strip */}
      <div className="fixed z-[62] left-0 right-0 flex items-center gap-3 px-5"
        style={{ top: 52, height: 52, background: "rgba(7,7,12,0.98)", borderBottom: "1px solid var(--app-border)", fontFamily: "Inter, system-ui, sans-serif" }}>

        <button onClick={selected ? () => setSelected(null) : onClose}
          className="flex items-center gap-1.5 shrink-0"
          style={{ color: "var(--app-text-muted)", background: "none", border: "none", cursor: "pointer", fontSize: 12, padding: 0 }}
          onMouseEnter={e => (e.currentTarget.style.color = "var(--app-text-primary)")}
          onMouseLeave={e => (e.currentTarget.style.color = "var(--app-text-muted)")}>
          <ArrowLeft size={13} /> {selected ? "Templates" : "Back"}
        </button>

        <div style={{ width: 1, height: 20, background: "var(--app-border)", flexShrink: 0 }} />

        <div className="flex items-center gap-2 flex-1">
          {selected ? (
            <>
              <div style={{ width: 22, height: 22, borderRadius: 6, background: `${selected.accentColor}20`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                {SelectedIcon && <SelectedIcon size={12} style={{ color: selected.accentColor }} />}
              </div>
              <span style={{ color: "var(--app-text-primary)", fontSize: 14, fontWeight: 600 }}>{selected.name}</span>
              <span style={{ color: "var(--app-text-muted)", fontSize: 11 }}>{selected.objectCount} objects · {totalFields} fields</span>
            </>
          ) : (
            <span style={{ color: "var(--app-text-primary)", fontSize: 14, fontWeight: 600 }}>Browse Templates</span>
          )}
        </div>

        {selected && <span style={{ color: "#FCD34D", fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", flexShrink: 0 }}>STEP 2: PREVIEW & DEPLOY</span>}

        <button onClick={handleDeploy} disabled={!selected}
          className="flex items-center gap-2 px-4 py-2 rounded-lg shrink-0"
          style={{
            background: selected ? "linear-gradient(135deg,var(--app-accent),var(--app-accent-light))" : "var(--app-border-subtle)",
            color: selected ? "#fff" : "var(--app-text-subtle)",
            fontSize: 13, fontWeight: 600, border: "none",
            cursor: selected ? "pointer" : "not-allowed",
            boxShadow: selected ? "0 2px 14px var(--app-border-accent-strong)" : "none", transition: "all 0.2s",
          }}>
          <Zap size={13} /> Deploy All
        </button>
      </div>

      {/* Right sidebar */}
      <div className="fixed z-[60] flex flex-col"
        style={{ right: 0, top: 104, bottom: 0, width: 360, background: "rgba(7,7,12,0.97)", borderLeft: "1px solid rgba(255,255,255,0.09)", fontFamily: "Inter, system-ui, sans-serif", animation: "slideFromRight 0.22s ease", overflow: "hidden" }}>

        {/* ── Template List ── */}
        {!selected && (
          <div className="flex-1 overflow-y-auto" style={{ scrollbarWidth: "none" }}>
            <div className="px-5 pt-5 pb-2" style={{ color: "var(--app-text-muted)", fontSize: 11, lineHeight: 1.6 }}>
              Choose a pre-built schema. All objects and fields will be previewed in the graph before you deploy.
            </div>
            {TEMPLATES.map((tpl, i) => {
              const Icon = tpl.icon;
              return (
                <div key={tpl.id}
                  onClick={() => { setSelected(tpl); setExpandedObj(null); }}
                  className="flex items-start gap-3 mx-4 mb-3 p-4 rounded-xl cursor-pointer"
                  style={{ background: "var(--app-shell-bg-subtle)", border: "1px solid var(--app-border-subtle)", animation: `tplCardIn 0.2s ease ${i * 0.04}s both`, transition: "all 0.15s" }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = "var(--app-border-subtle)"; (e.currentTarget as HTMLElement).style.borderColor = `${tpl.accentColor}44`; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = "var(--app-shell-bg-subtle)"; (e.currentTarget as HTMLElement).style.borderColor = "var(--app-border-subtle)"; }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: `${tpl.accentColor}18`, border: `1px solid ${tpl.accentColor}30`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <Icon size={16} style={{ color: tpl.accentColor }} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="flex items-center gap-2">
                      <span style={{ color: "var(--app-text-primary)", fontSize: 14, fontWeight: 600 }}>{tpl.name}</span>
                      <span style={{ background: `${tpl.accentColor}18`, border: `1px solid ${tpl.accentColor}30`, color: tpl.accentColor, fontSize: 9, fontWeight: 700, letterSpacing: "0.08em", padding: "2px 7px", borderRadius: 999 }}>
                        {tpl.objectCount} OBJECTS
                      </span>
                    </div>
                    <div style={{ color: "var(--app-text-secondary)", fontSize: 12, marginTop: 3 }}>{tpl.tagline}</div>
                    <div style={{ color: "var(--app-text-muted)", fontSize: 11, marginTop: 2 }}>
                      {tpl.fieldCount} fields · {tpl.objEdges.length} relationships
                    </div>
                  </div>
                  <ChevronRight size={14} style={{ color: "var(--app-text-disabled)", flexShrink: 0, marginTop: 4 }} />
                </div>
              );
            })}
          </div>
        )}

        {/* ── Template Detail ── */}
        {selected && (
          <div className="flex-1 overflow-y-auto" style={{ scrollbarWidth: "none" }}>
            {/* Template summary */}
            <div className="px-5 py-4 shrink-0" style={{ borderBottom: "1px solid var(--app-border-subtle)" }}>
              <p style={{ color: "var(--app-text-secondary)", fontSize: 12, lineHeight: 1.6, margin: 0 }}>{selected.description}</p>
              <div className="flex items-center gap-3 mt-3">
                {[
                  { label: "Objects", value: selected.objectCount },
                  { label: "Fields", value: totalFields },
                  { label: "Relations", value: selected.objEdges.length },
                ].map(s => (
                  <div key={s.label} className="flex-1 text-center py-2 rounded-lg"
                    style={{ background: `${selected.accentColor}10`, border: `1px solid ${selected.accentColor}20` }}>
                    <div style={{ color: selected.accentColor, fontSize: 16, fontWeight: 700 }}>{s.value}</div>
                    <div style={{ color: "var(--app-text-muted)", fontSize: 10 }}>{s.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Object list */}
            <div className="px-5 pt-3 pb-1">
              <div style={{ color: "var(--app-text-muted)", fontSize: 10, letterSpacing: "0.1em", fontWeight: 600, marginBottom: 8 }}>
                OBJECTS IN THIS TEMPLATE
              </div>
            </div>

            {selected.objects.map((obj) => {
              const isOpen = expandedObj === obj.name;
              return (
                <div key={obj.name} style={{ borderBottom: "1px solid var(--app-shell-bg-input)" }}>
                  <button onClick={() => setExpandedObj(isOpen ? null : obj.name)}
                    className="flex items-center gap-3 w-full px-5 py-3"
                    style={{ background: "none", border: "none", cursor: "pointer", transition: "background 0.12s" }}
                    onMouseEnter={e => (e.currentTarget.style.background = "var(--app-shell-bg-subtle)")}
                    onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                    <div style={{ width: 26, height: 26, borderRadius: 8, background: `${obj.color}20`, border: `1px solid ${obj.color}30`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      <div style={{ width: 8, height: 8, borderRadius: "50%", background: obj.color }} />
                    </div>
                    <span style={{ color: "var(--app-text-primary)", fontSize: 13, fontWeight: 500, flex: 1, textAlign: "left" }}>{obj.name}</span>
                    <span style={{ color: "var(--app-text-subtle)", fontSize: 10 }}>{obj.fields.length} fields</span>
                    <ChevronDown size={12} style={{ color: "var(--app-text-subtle)", transform: isOpen ? "rotate(180deg)" : "none", transition: "transform 0.2s", flexShrink: 0 }} />
                  </button>

                  {isOpen && (
                    <div style={{ paddingBottom: 8 }}>
                      {obj.fields.map((f, fi) => {
                        const Icon = FT_ICON[f.type] ?? Type;
                        const color = FT_COLOR[f.type] ?? "var(--app-text-secondary)";
                        return (
                          <div key={fi} className="flex items-center gap-3 px-5 py-2">
                            <div style={{ width: 22, height: 22, borderRadius: 6, background: `${color}15`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                              <Icon size={10} style={{ color }} />
                            </div>
                            <span style={{ color: "var(--app-text-body)", fontSize: 12, flex: 1 }}>{f.label}</span>
                            <span style={{ color: "#374157", fontSize: 10 }}>{f.type}</span>
                            {f.required && <span style={{ color: "var(--app-accent)55", fontSize: 9, fontWeight: 700 }}>REQ</span>}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Relationships */}
            {selected.objEdges.length > 0 && (
              <div className="px-5 pt-4 pb-3">
                <div style={{ color: "var(--app-text-muted)", fontSize: 10, letterSpacing: "0.1em", fontWeight: 600, marginBottom: 8 }}>
                  RELATIONSHIPS ({selected.objEdges.length})
                </div>
                {selected.objEdges.map((e, i) => (
                  <div key={i} className="flex items-center gap-2 py-1.5">
                    <div style={{ color: "var(--app-text-secondary)", fontSize: 12 }}>{e.from}</div>
                    <div style={{ flex: 1, height: 1, background: "linear-gradient(to right, var(--app-toggle-off), rgba(99,102,241,0.4), var(--app-toggle-off))" }} />
                    <div style={{ color: "var(--app-text-secondary)", fontSize: 12 }}>{e.to}</div>
                  </div>
                ))}
              </div>
            )}

            {/* Preview graph note */}
            <div className="mx-5 mb-4 mt-2 flex items-center gap-2 px-3 py-2.5 rounded-lg"
              style={{ background: "rgba(99,102,241,0.06)", border: "1px solid rgba(99,102,241,0.18)" }}>
              <div style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--app-accent)", boxShadow: "0 0 6px var(--app-accent)", flexShrink: 0 }} />
              <span style={{ color: "var(--app-accent-light)", fontSize: 11 }}>
                All {selected.objectCount} objects + {totalFields} fields are <strong style={{ color: "var(--app-text-accent-muted)" }}>live in the graph</strong>
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Center floating card — template summary overlay (over graph) */}
      {selected && (
        <div className="fixed z-[58] pointer-events-none"
          style={{ left: 216, right: 360, top: 104, bottom: 0, display: "flex", alignItems: "flex-start", justifyContent: "center" }}>
          <div style={{
            pointerEvents: "auto", marginTop: 20,
            background: "var(--app-shell-bg-floating-soft)", border: `1px solid ${selected.accentColor}33`,
            borderRadius: 14, padding: "16px 20px",
            boxShadow: `0 16px 48px rgba(0,0,0,0.8), 0 0 0 1px ${selected.accentColor}18 inset`,
            minWidth: 320, maxWidth: 420,
          }}>
            <div className="flex items-center gap-3 mb-3">
              <div style={{ width: 32, height: 32, borderRadius: 9, background: `${selected.accentColor}20`, border: `1px solid ${selected.accentColor}30`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                {SelectedIcon && <SelectedIcon size={15} style={{ color: selected.accentColor }} />}
              </div>
              <div>
                <div style={{ color: "#F9FAFB", fontSize: 14, fontWeight: 700 }}>{selected.name} Template</div>
                <div style={{ color: "var(--app-text-muted)", fontSize: 11 }}>{selected.objectCount} objects visible in graph</div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {selected.objects.map(obj => (
                <div key={obj.name} className="flex items-center gap-1.5 px-2.5 py-1 rounded-full"
                  style={{ background: `${obj.color}15`, border: `1px solid ${obj.color}30` }}>
                  <div style={{ width: 5, height: 5, borderRadius: "50%", background: obj.color }} />
                  <span style={{ color: obj.color, fontSize: 11, fontWeight: 500 }}>{obj.name}</span>
                  <span style={{ color: "var(--app-text-disabled)", fontSize: 10 }}>{obj.fields.length}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
