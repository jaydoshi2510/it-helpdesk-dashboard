"use strict";
/* Run with: node --test   (no dependencies, uses Node's built-in runner) */

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  buildTickets, slaDeadline, slaStatus, computeStats, filterTickets,
} = require("../app.js");

const NOW = new Date("2026-12-19T15:00:00");
const tickets = buildTickets(NOW);

test("sample data builds 15 tickets with ids and dates", () => {
  assert.equal(tickets.length, 15);
  assert.ok(tickets.every((t) => t.id > 0 && t.createdAt instanceof Date));
});

test("SLA deadline follows priority target (P1 = 4h)", () => {
  const p1 = tickets.find((t) => t.priority === "P1");
  assert.equal((slaDeadline(p1) - p1.createdAt) / 3600000, 4);
});

test("breached / at-risk / on-track / done classification", () => {
  const stats = computeStats(tickets, NOW);
  // VPN P1 (6h old, 4h SLA) + export P3 (26h old, 24h SLA) are breached.
  assert.equal(stats.breached, 2);
  assert.ok(stats.atRisk >= 1);
  const resolved = tickets.find((t) => t.status === "Resolved");
  assert.equal(slaStatus(resolved, NOW), "done");
});

test("stats counts add up", () => {
  const stats = computeStats(tickets, NOW);
  assert.equal(stats.open + stats.resolved, stats.total);
  const categoryTotal = Object.values(stats.byCategory).reduce((a, b) => a + b, 0);
  const priorityTotal = Object.values(stats.byPriority).reduce((a, b) => a + b, 0);
  assert.equal(categoryTotal, stats.open);
  assert.equal(priorityTotal, stats.open);
});

test("filters: open by default, priority, and search", () => {
  assert.ok(filterTickets(tickets).every((t) => t.status !== "Resolved"));
  assert.ok(filterTickets(tickets, { priority: "P1" }).every((t) => t.priority === "P1"));
  const found = filterTickets(tickets, { search: "vpn", status: "all" });
  assert.equal(found.length, 1);
  assert.match(found[0].subject, /VPN/);
  assert.equal(filterTickets(tickets, { search: "no-such-thing" }).length, 0);
});
