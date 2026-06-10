import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { db } from "@workspace/db";
import { clientsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { requireAuth, getUserEmail, ADMIN_EMAIL } from "../middlewares/authMiddleware";

const router: IRouter = Router();

router.get("/me/client", requireAuth, async (req, res) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) {
      res.status(401).json({ error: "unauthorized" });
      return;
    }

    const email = await getUserEmail(userId);

    if (email === ADMIN_EMAIL) {
      res.status(200).json({ role: "admin" });
      return;
    }

    let [client] = await db
      .select()
      .from(clientsTable)
      .where(eq(clientsTable.clerkUserId, userId));

    if (!client && email) {
      const [byEmail] = await db
        .select()
        .from(clientsTable)
        .where(eq(clientsTable.email, email));

      if (byEmail) {
        await db
          .update(clientsTable)
          .set({ clerkUserId: userId })
          .where(eq(clientsTable.id, byEmail.id));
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
    req.log.error({ err }, "Failed to get /me/client");
    res.status(500).json({ error: "internal_error" });
  }
});

export default router;
