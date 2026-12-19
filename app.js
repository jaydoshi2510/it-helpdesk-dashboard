"use strict";

/* IT Helpdesk Dashboard — plain JavaScript, no dependencies.
   Sample tickets are generated relative to "now" so SLA states
   (breached / at risk / on track) always demonstrate correctly.
   Swap SAMPLE_TICKETS for a fetch() to a real ticketing API to go live. */

const SLA_HOURS = { P1: 4, P2: 8, P3: 24, P4: 72 };
const AT_RISK_HOURS = 4;
const PRIORITY_COLORS = { P1: "#dc2626", P2: "#ea580c", P3: "#ca8a04", P4: "#4f46e5" };

// [subject, requester, category, priority, status, assignee, createdHoursAgo]
const SAMPLE_ROWS = [
  ["VPN down for everyone in the office", "priya.sharma", "Network", "P1", "In Progress", "jay.doshi", 6],
  ["Email server rejecting external mail", "ops.lead", "Email", "P1", "In Progress", "aisha.khan", 2],
  ["Locked out after password change", "marcus.lee", "Authentication", "P3", "New", "Unassigned", 3],
  ["Laptop battery swelling", "tom.becker", "Hardware", "P2", "In Progress", "jay.doshi", 7],
  ["Outlook calendar invite not sending", "sara.ahmed", "Email", "P4", "Waiting", "aisha.khan", 30],
  ["New hire account setup for Monday", "nina.patel", "Account", "P4", "New", "Unassigned", 50],
  ["App closes with error on export", "alex.roy", "Software", "P3", "In Progress", "dev.patel", 26],
  ["Wi-Fi drops in meeting room 3", "julia.kim", "Network", "P3", "New", "Unassigned", 5],
  ["Printer on third floor jammed", "omar.haddad", "Hardware", "P4", "Waiting", "dev.patel", 10],
  ["MFA prompts looping on phone", "julia.kim", "Authentication", "P2", "New", "Unassigned", 1],
  ["Shared drive access for finance folder", "priya.sharma", "Account", "P3", "Waiting", "jay.doshi", 20],
  ["Teams audio cutting out on calls", "tom.becker", "Software", "P3", "New", "Unassigned", 2],
  ["Monitor flickering, second display", "sara.ahmed", "Hardware", "P4", "Resolved", "aisha.khan", 80],
  ["Password reset for POS terminal", "store.mgr", "Authentication", "P2", "Resolved", "jay.doshi", 30],
  ["Slow login on warehouse PC", "shift.lead", "Software", "P3", "Resolved", "dev.patel", 55],
];

function buildTickets(now) {
  return SAMPLE_ROWS.map((row, index) => {
    const [subject, requester, category, priority, status, assignee, hoursAgo] = row;
    return {
      id: 1042 - index,
      subject, requester, category, priority, status, assignee,
      createdAt: new Date(now.getTime() - hoursAgo * 3600 * 1000),
    };
  });
}

function slaDeadline(ticket) {
  return new Date(ticket.createdAt.getTime() + SLA_HOURS[ticket.priority] * 3600 * 1000);
}

/** "breached" | "at-risk" | "on-track" | "done" for a ticket at time `now`. */
function slaStatus(ticket, now) {
  if (ticket.status === "Resolved") return "done";
  const hoursLeft = (slaDeadline(ticket) - now) / 3600000;
  if (hoursLeft < 0) return "breached";
  if (hoursLeft <= AT_RISK_HOURS) return "at-risk";
  return "on-track";
}

function slaLabel(ticket, now) {
  const status = slaStatus(ticket, now);
  if (status === "done") return "Resolved";
  const hoursLeft = (slaDeadline(ticket) - now) / 3600000;
  const abs = Math.abs(hoursLeft);
  const text = abs >= 24 ? `${(abs / 24).toFixed(1)}d` : `${abs.toFixed(1)}h`;
  return status === "breached" ? `Breached by ${text}` : `${text} left`;
}

function isOpen(ticket) {
  return ticket.status !== "Resolved";
}

function computeStats(tickets, now) {
  const open = tickets.filter(isOpen);
  const byCategory = {};
  const byPriority = { P1: 0, P2: 0, P3: 0, P4: 0 };
  for (const ticket of open) {
    byCategory[ticket.category] = (byCategory[ticket.category] || 0) + 1;
    byPriority[ticket.priority] += 1;
  }
  return {
    total: tickets.length,
    open: open.length,
    resolved: tickets.length - open.length,
    breached: open.filter((t) => slaStatus(t, now) === "breached").length,
    atRisk: open.filter((t) => slaStatus(t, now) === "at-risk").length,
    unassigned: open.filter((t) => t.assignee === "Unassigned").length,
    byCategory,
    byPriority,
  };
}

function filterTickets(tickets, { search = "", status = "open", priority = "all" } = {}) {
  const query = search.trim().toLowerCase();
  return tickets.filter((ticket) => {
    if (status === "open" && !isOpen(ticket)) return false;
    if (status !== "open" && status !== "all" && ticket.status !== status) return false;
    if (priority !== "all" && ticket.priority !== priority) return false;
    if (query) {
      const haystack = `#${ticket.id} ${ticket.subject} ${ticket.requester} ${ticket.assignee}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

/* ---------- Rendering (browser only) ---------- */

function drawBarChart(canvas, data) {
  const ctx = canvas.getContext("2d");
  const entries = Object.entries(data).sort((a, b) => b[1] - a[1]);
  const max = Math.max(...entries.map(([, v]) => v), 1);
  const { width, height } = canvas;
  const pad = { left: 110, right: 36, top: 10, bottom: 10 };
  const rowH = (height - pad.top - pad.bottom) / Math.max(entries.length, 1);
  ctx.clearRect(0, 0, width, height);
  ctx.font = "14px system-ui, sans-serif";
  entries.forEach(([label, value], i) => {
    const y = pad.top + i * rowH + rowH * 0.22;
    const barW = (width - pad.left - pad.right) * (value / max);
    ctx.fillStyle = "#5b6b7f";
    ctx.textAlign = "right";
    ctx.fillText(label, pad.left - 10, y + rowH * 0.38);
    ctx.fillStyle = "#2563eb";
    ctx.beginPath();
    ctx.roundRect(pad.left, y, Math.max(barW, 4), rowH * 0.56, 5);
    ctx.fill();
    ctx.fillStyle = "#16202e";
    ctx.textAlign = "left";
    ctx.fillText(String(value), pad.left + barW + 8, y + rowH * 0.38);
  });
}

function drawDoughnut(canvas, data) {
  const ctx = canvas.getContext("2d");
  const entries = Object.entries(data).filter(([, v]) => v > 0);
  const total = entries.reduce((sum, [, v]) => sum + v, 0) || 1;
  const cx = canvas.width / 2, cy = canvas.height / 2;
  const radius = Math.min(cx, cy) - 16;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  let angle = -Math.PI / 2;
  for (const [label, value] of entries) {
    const sweep = (value / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, angle, angle + sweep);
    ctx.closePath();
    ctx.fillStyle = PRIORITY_COLORS[label];
    ctx.fill();
    angle += sweep;
  }
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.58, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.fillStyle = "#16202e";
  ctx.font = "bold 30px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(String(total), cx, cy + 2);
  ctx.font = "13px system-ui, sans-serif";
  ctx.fillStyle = "#5b6b7f";
  ctx.fillText("open", cx, cy + 22);
}

function render() {
  const now = new Date();
  const tickets = buildTickets(now);
  const stats = computeStats(tickets, now);

  document.getElementById("updatedAt").textContent =
    `Updated ${now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`;
  document.getElementById("kpiOpen").textContent = stats.open;
  document.getElementById("kpiOpenNote").textContent = `${stats.unassigned} unassigned`;
  document.getElementById("kpiBreached").textContent = stats.breached;
  document.getElementById("kpiAtRisk").textContent = stats.atRisk;
  document.getElementById("kpiResolved").textContent = stats.resolved;
  document.getElementById("kpiResolvedNote").textContent =
    `of ${stats.total} tickets in sample`;

  drawBarChart(document.getElementById("categoryChart"), stats.byCategory);
  drawDoughnut(document.getElementById("priorityChart"), stats.byPriority);
  document.getElementById("priorityLegend").innerHTML = Object.entries(stats.byPriority)
    .map(([p, n]) => `<li><span class="swatch" style="background:${PRIORITY_COLORS[p]}"></span>${p}: ${n}</li>`)
    .join("");

  const filters = {
    search: document.getElementById("searchInput").value,
    status: document.getElementById("statusFilter").value,
    priority: document.getElementById("priorityFilter").value,
  };
  const visible = filterTickets(tickets, filters)
    .sort((a, b) => slaDeadline(a) - slaDeadline(b)); // most urgent SLA first

  document.getElementById("ticketRows").innerHTML = visible.map((t) => {
    const status = slaStatus(t, now);
    return `<tr>
      <td>#${t.id}</td><td>${t.subject}</td><td>${t.requester}</td><td>${t.category}</td>
      <td><span class="badge ${t.priority.toLowerCase()}">${t.priority}</span></td>
      <td>${t.status}</td><td>${t.assignee}</td>
      <td><span class="badge ${status}">${slaLabel(t, now)}</span></td>
    </tr>`;
  }).join("");
  document.getElementById("emptyState").hidden = visible.length > 0;
}

if (typeof document !== "undefined") {
  for (const id of ["searchInput", "statusFilter", "priorityFilter"]) {
    document.getElementById(id).addEventListener("input", render);
  }
  render();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    SLA_HOURS, buildTickets, slaDeadline, slaStatus, slaLabel,
    computeStats, filterTickets, isOpen,
  };
}
