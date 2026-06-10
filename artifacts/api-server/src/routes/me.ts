import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { db } from "@workspace/db";
import { clientsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { requireAuth, getUserEmail, ADMIN_EMAIL } from "../middlewares/authMiddleware";
import { sendRebalanceAlert, sendNewsDigest, emailEnabled } from "../lib/email";

const router: IRouter = Router();

/* ─────────────────────────────────────────
   GET /api/me/client
   Returns the current user's role + linked client info.
───────────────────────────────────────── */
router.get("/me/client", requireAuth, async (req, res) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) { res.status(401).json({ error: "unauthorized" }); return; }

    const email = await getUserEmail(userId);

    if (email === ADMIN_EMAIL) {
      res.json({ role: "admin" });
      return;
    }

    let [client] = await db.select().from(clientsTable).where(eq(clientsTable.clerkUserId, userId));

    if (!client && email) {
      const [byEmail] = await db.select().from(clientsTable).where(eq(clientsTable.email, email));
      if (byEmail) {
        await db.update(clientsTable).set({ clerkUserId: userId }).where(eq(clientsTable.id, byEmail.id));
        client = { ...byEmail, clerkUserId: userId };
      }
    }

    if (!client) {
      res.status(404).json({ error: "not_found", message: "No client portfolio linked to this account" });
      return;
    }

    res.json({
      role: "client",
      clientId: client.id,
      fullName: client.fullName,
      email: client.email,
      portfolioName: client.portfolioName,
    });
  } catch (err) {
    req.log.error({ err }, "GET /me/client failed");
    res.status(500).json({ error: "internal_error" });
  }
});

/* ─────────────────────────────────────────
   POST /api/me/portfolio
   Self-service portfolio creation for new users.
───────────────────────────────────────── */
router.post("/me/portfolio", requireAuth, async (req, res) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) { res.status(401).json({ error: "unauthorized" }); return; }

    const email = await getUserEmail(userId);

    // Prevent admin from creating a portfolio
    if (email === ADMIN_EMAIL) {
      res.status(403).json({ error: "forbidden", message: "Admin accounts cannot have a portfolio" });
      return;
    }

    // Check if already has a portfolio
    const [existing] = await db.select().from(clientsTable).where(eq(clientsTable.clerkUserId, userId));
    if (existing) {
      res.status(409).json({
        error: "conflict",
        message: "Portfolio already exists",
        clientId: existing.id,
      });
      return;
    }

    // Also check by email to prevent duplicates
    if (email) {
      const [byEmail] = await db.select().from(clientsTable).where(eq(clientsTable.email, email));
      if (byEmail) {
        // Auto-link and return
        await db.update(clientsTable).set({ clerkUserId: userId }).where(eq(clientsTable.id, byEmail.id));
        res.json({ role: "client", clientId: byEmail.id, fullName: byEmail.fullName, email: byEmail.email, portfolioName: byEmail.portfolioName });
        return;
      }
    }

    const { fullName, portfolioName, riskProfile, emailNotifications, emailDigest } = req.body as {
      fullName?: string;
      portfolioName?: string;
      riskProfile?: string;
      emailNotifications?: boolean;
      emailDigest?: boolean;
    };

    if (!fullName?.trim() || !portfolioName?.trim()) {
      res.status(400).json({ error: "bad_request", message: "fullName and portfolioName are required" });
      return;
    }

    const [client] = await db.insert(clientsTable).values({
      clerkUserId: userId,
      fullName: fullName.trim(),
      email: email ?? req.body.email ?? "",
      portfolioName: portfolioName.trim(),
      riskProfile: riskProfile ?? "moderate",
      emailNotifications: emailNotifications ?? true,
      emailDigest: emailDigest ?? false,
    }).returning();

    res.status(201).json({
      role: "client",
      clientId: client.id,
      fullName: client.fullName,
      email: client.email,
      portfolioName: client.portfolioName,
    });
  } catch (err) {
    req.log.error({ err }, "POST /me/portfolio failed");
    res.status(500).json({ error: "internal_error" });
  }
});

/* ─────────────────────────────────────────
   GET /api/me/preferences
   Returns email notification preferences.
───────────────────────────────────────── */
router.get("/me/preferences", requireAuth, async (req, res) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) { res.status(401).json({ error: "unauthorized" }); return; }

    const email = await getUserEmail(userId);
    const [client] = await db.select({ emailNotifications: clientsTable.emailNotifications, emailDigest: clientsTable.emailDigest })
      .from(clientsTable)
      .where(eq(clientsTable.clerkUserId, userId));

    const [byEmail] = !client && email
      ? await db.select({ emailNotifications: clientsTable.emailNotifications, emailDigest: clientsTable.emailDigest })
          .from(clientsTable)
          .where(eq(clientsTable.email, email))
      : [null];

    const prefs = client ?? byEmail;
    if (!prefs) { res.status(404).json({ error: "not_found" }); return; }

    res.json({ emailNotifications: prefs.emailNotifications, emailDigest: prefs.emailDigest, emailEnabled: emailEnabled() });
  } catch (err) {
    req.log.error({ err }, "GET /me/preferences failed");
    res.status(500).json({ error: "internal_error" });
  }
});

/* ─────────────────────────────────────────
   PUT /api/me/preferences
   Update email notification preferences.
───────────────────────────────────────── */
router.put("/me/preferences", requireAuth, async (req, res) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) { res.status(401).json({ error: "unauthorized" }); return; }

    const email = await getUserEmail(userId);

    let [client] = await db.select({ id: clientsTable.id }).from(clientsTable).where(eq(clientsTable.clerkUserId, userId));
    if (!client && email) {
      const [byEmail] = await db.select({ id: clientsTable.id }).from(clientsTable).where(eq(clientsTable.email, email));
      client = byEmail ?? null;
    }

    if (!client) { res.status(404).json({ error: "not_found" }); return; }

    const { emailNotifications, emailDigest } = req.body as { emailNotifications?: boolean; emailDigest?: boolean };

    const update: Partial<{ emailNotifications: boolean; emailDigest: boolean }> = {};
    if (typeof emailNotifications === "boolean") update.emailNotifications = emailNotifications;
    if (typeof emailDigest === "boolean") update.emailDigest = emailDigest;

    const [updated] = await db.update(clientsTable).set(update).where(eq(clientsTable.id, client.id)).returning({
      emailNotifications: clientsTable.emailNotifications,
      emailDigest: clientsTable.emailDigest,
    });

    res.json({ emailNotifications: updated.emailNotifications, emailDigest: updated.emailDigest, emailEnabled: emailEnabled() });
  } catch (err) {
    req.log.error({ err }, "PUT /me/preferences failed");
    res.status(500).json({ error: "internal_error" });
  }
});

/* ─────────────────────────────────────────
   POST /api/me/digest
   Send the news digest to the current user.
───────────────────────────────────────── */
router.post("/me/digest", requireAuth, async (req, res) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) { res.status(401).json({ error: "unauthorized" }); return; }

    const email = await getUserEmail(userId);

    let [client] = await db.select().from(clientsTable).where(eq(clientsTable.clerkUserId, userId));
    if (!client && email) {
      const [byEmail] = await db.select().from(clientsTable).where(eq(clientsTable.email, email));
      client = byEmail ?? null;
    }

    if (!client) { res.status(404).json({ error: "not_found" }); return; }

    if (!emailEnabled()) {
      res.status(503).json({ error: "email_not_configured", message: "Email is not configured. Set SMTP_HOST, SMTP_USER, and SMTP_PASS environment variables." });
      return;
    }

    // Fetch news from internal API
    let articles: Array<{ title: string; sentiment?: string; regimes?: string[]; source?: string }> = [];
    try {
      const port = process.env.PORT ?? "8080";
      const newsRes = await fetch(`http://localhost:${port}/api/news`);
      if (newsRes.ok) {
        const newsData = await newsRes.json() as { articles?: typeof articles };
        articles = newsData.articles ?? [];
      }
    } catch {
      // proceed without news
    }

    await sendNewsDigest(
      { email: client.email, fullName: client.fullName, portfolioName: client.portfolioName },
      articles
    );

    req.log.info({ clientId: client.id }, "Sent news digest");
    res.json({ success: true, message: `Digest sent to ${client.email}` });
  } catch (err) {
    req.log.error({ err }, "POST /me/digest failed");
    res.status(500).json({ error: "internal_error" });
  }
});

/* ─────────────────────────────────────────
   POST /api/me/test-alert
   Send a test rebalance alert email.
───────────────────────────────────────── */
router.post("/me/test-alert", requireAuth, async (req, res) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) { res.status(401).json({ error: "unauthorized" }); return; }

    const email = await getUserEmail(userId);
    let [client] = await db.select().from(clientsTable).where(eq(clientsTable.clerkUserId, userId));
    if (!client && email) {
      const [byEmail] = await db.select().from(clientsTable).where(eq(clientsTable.email, email));
      client = byEmail ?? null;
    }

    if (!client) { res.status(404).json({ error: "not_found" }); return; }

    if (!emailEnabled()) {
      res.status(503).json({ error: "email_not_configured", message: "Email is not configured. Set SMTP_HOST, SMTP_USER, and SMTP_PASS." });
      return;
    }

    await sendRebalanceAlert(
      { email: client.email, fullName: client.fullName, portfolioName: client.portfolioName },
      { signalType: "test_signal", summaryText: "This is a test alert from 401k-Maxxing. Your email notifications are working!", driftScore: 0.08 }
    );

    res.json({ success: true, message: `Test alert sent to ${client.email}` });
  } catch (err) {
    req.log.error({ err }, "POST /me/test-alert failed");
    res.status(500).json({ error: "internal_error" });
  }
});

export default router;
