const prisma = require("../utils/prisma");

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 200;

// a bare date (2026-09-30) means "through the end of that day"
const endExclusive = (to) => {
  const d = new Date(to);
  return /^\d{4}-\d{2}-\d{2}$/.test(to) ? new Date(d.getTime() + 24 * 60 * 60 * 1000) : d;
};

/** Newest first. Filters are all optional and already validated by the route's validator. */
async function listAuditLogs({ userId, patientId, action, from, to, page = 1, limit = DEFAULT_LIMIT }) {
  const take = Math.min(Math.max(Number(limit) || DEFAULT_LIMIT, 1), MAX_LIMIT);
  const skip = (Math.max(Number(page) || 1, 1) - 1) * take;
  const where = {
    ...(userId ? { userId: Number(userId) } : {}),
    ...(patientId ? { patientId: Number(patientId) } : {}),
    ...(action ? { action } : {}),
    ...(from || to ? { createdAt: { ...(from ? { gte: new Date(from) } : {}), ...(to ? { lt: endExclusive(to) } : {}) } } : {}),
  };

  const [total, rows] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({ where, orderBy: { id: "desc" }, take, skip }),
  ]);

  // show who did it without a second round trip from the UI
  const userIds = [...new Set(rows.map((r) => r.userId).filter(Boolean))];
  const users = userIds.length
    ? await prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true, fullName: true } })
    : [];
  const names = new Map(users.map((u) => [u.id, u.fullName]));

  return {
    total,
    page: Math.max(Number(page) || 1, 1),
    limit: take,
    logs: rows.map((r) => ({ ...r, userName: r.userId ? (names.get(r.userId) ?? null) : null })),
  };
}

module.exports = { listAuditLogs };
