import { getAuth, createClerkClient } from "@clerk/express";
import type { RequestHandler } from "express";
import { db } from "@workspace/db";
import { clientsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";

export const ADMIN_EMAIL = "linhdieudang.work@gmail.com";

const clerk = createClerkClient({
  secretKey: process.env.CLERK_SECRET_KEY,
});

export async function getUserEmail(userId: string): Promise<string | null> {
  try {
    const user = await clerk.users.getUser(userId);
    const primary = user.emailAddresses.find((e) => e.id === user.primaryEmailAddressId);
    return primary?.emailAddress ?? null;
  } catch {
    return null;
  }
}

export const requireAuth: RequestHandler = (req, res, next) => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "unauthorized", message: "Authentication required" });
    return;
  }
  next();
};

export const requireAdmin: RequestHandler = async (req, res, next) => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "unauthorized", message: "Authentication required" });
    return;
  }
  const email = await getUserEmail(userId);
  if (email !== ADMIN_EMAIL) {
    res.status(403).json({ error: "forbidden", message: "Admin access required" });
    return;
  }
  next();
};

export const requireClientAccess: RequestHandler = async (req, res, next) => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "unauthorized", message: "Authentication required" });
    return;
  }
  const email = await getUserEmail(userId);
  if (email === ADMIN_EMAIL) {
    next();
    return;
  }
  const clientId = parseInt(req.params.clientId);
  if (isNaN(clientId)) {
    res.status(400).json({ error: "bad_request", message: "Invalid client ID" });
    return;
  }
  const [client] = await db
    .select({ id: clientsTable.id, clerkUserId: clientsTable.clerkUserId, email: clientsTable.email })
    .from(clientsTable)
    .where(eq(clientsTable.id, clientId));
  if (!client) {
    res.status(404).json({ error: "not_found", message: "Client not found" });
    return;
  }
  if (client.clerkUserId === userId || client.email === email) {
    next();
    return;
  }
  res.status(403).json({ error: "forbidden", message: "Access denied to this client" });
};
