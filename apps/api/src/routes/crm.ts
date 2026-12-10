import { Router } from "express";
import { prisma } from "../lib/prisma";
import { requireAuth, requireStaff } from "../middleware/auth";

const router = Router();

router.use(requireAuth);

// DASHBOARD
router.get("/dashboard", async (_req, res) => {
  try {
    const [
      companies,
      contacts,
      activeDeals,
      wonDeals,
      tasks,
      recentDeals,
      upcomingTasks,
      stageCounts,
    ] = await Promise.all([
      prisma.company.count(),
      prisma.contact.count({ where: { ownerId: _req.user!.id } }),
      prisma.deal.aggregate({
        where: { ownerId: _req.user!.id, stage: { notIn: ["WON", "LOST"] } },
        _count: { id: true },
        _sum: { value: true },
      }),
      prisma.deal.aggregate({
        where: { ownerId: _req.user!.id, stage: "WON" },
        _sum: { value: true },
        _count: { id: true },
      }),
      prisma.task.count({ where: { ownerId: _req.user!.id, status: { not: "COMPLETED" } } }),
      prisma.deal.findMany({
        where: { ownerId: _req.user!.id },
        take: 6,
        orderBy: { updatedAt: "desc" },
        include: { company: true, owner: { select: { name: true } } },
      }),
      prisma.task.findMany({
        where: { ownerId: _req.user!.id, status: { not: "COMPLETED" } },
        take: 6,
        orderBy: { dueDate: "asc" },
      }),
      prisma.deal.groupBy({
        by: ["stage"],
        where: { ownerId: _req.user!.id },
        _count: { id: true },
        _sum: { value: true },
      }),
    ]);

    return res.json({
      stats: {
        companies,
        contacts,
        activeDeals: activeDeals._count.id,
        activePipelineValue: activeDeals._sum.value ?? 0,
        wonDeals: wonDeals._count.id,
        wonRevenue: wonDeals._sum.value ?? 0,
        pendingTasks: tasks,
      },
      recentDeals,
      upcomingTasks,
      pipeline: stageCounts,
    });
  } catch (error) {
    console.error("[DASHBOARD_ERROR]", error);
    return res.status(500).json({ message: "Could not load dashboard" });
  }
});

// COMPANIES
router.get("/companies", async (_req, res) => {
  const items = await prisma.company.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { contacts: true, deals: true } } },
  });
  return res.json(items);
});

router.post("/companies", requireStaff, async (req, res) => {
  const { name, industry, website, email, phone } = req.body;

  if (!name || typeof name !== "string") {
    return res.status(400).json({ message: "Company name is required" });
  }

  const item = await prisma.company.create({
    data: { name, industry, website, email, phone },
  });
  return res.status(201).json(item);
});

router.patch("/companies/:id", requireStaff, async (req, res) => {
  const { name, industry, website, email, phone } = req.body;
  const item = await prisma.company.update({
    where: { id: String(req.params.id) },
    data: { name, industry, website, email, phone },
  });
  return res.json(item);
});

router.delete("/companies/:id", requireStaff, async (req, res) => {
  await prisma.company.delete({ where: { id: String(req.params.id) } });
  return res.json({ message: "Company deleted" });
});

// CONTACTS
router.get("/contacts", async (_req, res) => {
  const items = await prisma.contact.findMany({
    where: { ownerId: _req.user!.id },
    orderBy: { createdAt: "desc" },
    include: {
      company: true,
      owner: { select: { id: true, name: true, email: true } },
    },
  });
  return res.json(items);
});

router.post("/contacts", async (req, res) => {
  const { firstName, lastName, email, phone, position, companyId } = req.body;

  if (!firstName || !lastName) {
    return res.status(400).json({ message: "First and last name are required" });
  }

  const item = await prisma.contact.create({
    data: {
      firstName,
      lastName,
      email,
      phone,
      position,
      companyId: companyId || null,
      ownerId: req.user!.id,
    },
    include: { company: true },
  });

  return res.status(201).json(item);
});

router.patch("/contacts/:id", async (req, res) => {
  const { firstName, lastName, email, phone, position, companyId } = req.body;

  const item = await prisma.contact.update({
    where: { id: req.params.id, ownerId: req.user!.id },
    data: { firstName, lastName, email, phone, position, companyId },
    include: { company: true },
  });

  return res.json(item);
});

router.delete("/contacts/:id", async (req, res) => {
  await prisma.contact.delete({ where: { id: req.params.id, ownerId: req.user!.id } });
  return res.json({ message: "Contact deleted" });
});

// DEALS
router.get("/deals", async (_req, res) => {
  const items = await prisma.deal.findMany({
    where: { ownerId: _req.user!.id },
    orderBy: { updatedAt: "desc" },
    include: {
      company: true,
      owner: { select: { id: true, name: true, email: true } },
    },
  });
  return res.json(items);
});

router.post("/deals", async (req, res) => {
  const { title, value, stage, probability, expectedAt, companyId } = req.body;

  if (!title || typeof title !== "string") {
    return res.status(400).json({ message: "Deal title is required" });
  }

  const validStages = ["LEAD", "QUALIFIED", "PROPOSAL", "NEGOTIATION", "WON", "LOST"];
  if (stage && !validStages.includes(stage)) {
    return res.status(400).json({ message: "Invalid deal stage" });
  }

  const item = await prisma.deal.create({
    data: {
      title,
      value: Number(value) || 0,
      stage: stage || "LEAD",
      probability: Number(probability) || 10,
      expectedAt: expectedAt ? new Date(expectedAt) : null,
      companyId: companyId || null,
      ownerId: req.user!.id,
    },
    include: { company: true },
  });

  return res.status(201).json(item);
});

router.patch("/deals/:id", async (req, res) => {
  const { title, value, stage, probability, expectedAt, companyId } = req.body;

  const item = await prisma.deal.update({
    where: { id: req.params.id, ownerId: req.user!.id },
    data: {
      title,
      value: value === undefined ? undefined : Number(value),
      stage,
      probability: probability === undefined ? undefined : Number(probability),
      expectedAt: expectedAt === undefined ? undefined : (expectedAt ? new Date(expectedAt) : null),
      companyId,
    },
    include: { company: true },
  });

  return res.json(item);
});

router.delete("/deals/:id", async (req, res) => {
  await prisma.deal.delete({ where: { id: req.params.id, ownerId: req.user!.id } });
  return res.json({ message: "Deal deleted" });
});

// TASKS
router.get("/tasks", async (_req, res) => {
  const items = await prisma.task.findMany({
    where: { ownerId: _req.user!.id },
    orderBy: [{ dueDate: "asc" }, { createdAt: "desc" }],
    include: { owner: { select: { id: true, name: true } } },
  });
  return res.json(items);
});

router.post("/tasks", async (req, res) => {
  const { title, description, dueDate } = req.body;

  if (!title || typeof title !== "string") {
    return res.status(400).json({ message: "Task title is required" });
  }

  const item = await prisma.task.create({
    data: {
      title,
      description,
      dueDate: dueDate ? new Date(dueDate) : null,
      ownerId: req.user!.id,
    },
  });

  return res.status(201).json(item);
});

router.patch("/tasks/:id", async (req, res) => {
  const { title, description, dueDate, status } = req.body;
  const validStatuses = ["TODO", "IN_PROGRESS", "COMPLETED"];

  if (status && !validStatuses.includes(status)) {
    return res.status(400).json({ message: "Invalid task status" });
  }

  const item = await prisma.task.update({
    where: { id: req.params.id, ownerId: req.user!.id },
    data: {
      title,
      description,
      dueDate: dueDate === undefined ? undefined : (dueDate ? new Date(dueDate) : null),
      status,
    },
  });

  return res.json(item);
});

router.delete("/tasks/:id", async (req, res) => {
  await prisma.task.delete({ where: { id: req.params.id, ownerId: req.user!.id } });
  return res.json({ message: "Task deleted" });
});

export default router;
