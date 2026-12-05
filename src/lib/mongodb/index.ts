import { MongoClient, type Db } from "mongodb";
import { getMongoDbName, getMongoUri } from "@/lib/env";

const globalForMongo = globalThis as unknown as {
  _mongoClient?: MongoClient;
  _mongoClientPromise?: Promise<MongoClient>;
  _mongoIndexesEnsured?: Promise<void>;
};

function resetClientState(): void {
  globalForMongo._mongoClient = undefined;
  globalForMongo._mongoClientPromise = undefined;
  globalForMongo._mongoIndexesEnsured = undefined;
  (globalThis as { _betterAuth?: unknown })._betterAuth = undefined;
}

function createClient(): MongoClient {
  const uri = getMongoUri();
  const client = new MongoClient(uri, {
    maxPoolSize: 10,
    minPoolSize: 1,
    serverSelectionTimeoutMS: 5000,
  });
  client.on("topologyClosed", resetClientState);
  client.on("close", resetClientState);
  return client;
}

export function getClientInstance(): MongoClient {
  if (!globalForMongo._mongoClient) {
    globalForMongo._mongoClient = createClient();
  }
  return globalForMongo._mongoClient;
}

/**
 * Returns a connected MongoClient singleton.
 * Safe across Next.js dev hot-reloads and serverless invocations.
 */
export async function getMongoClient(): Promise<MongoClient> {
  if (!globalForMongo._mongoClientPromise) {
    const client = getClientInstance();
    globalForMongo._mongoClientPromise = client.connect().catch((err) => {
      resetClientState();
      throw err;
    });
  }
  return globalForMongo._mongoClientPromise;
}

/**
 * Synchronous Db handle backed by the singleton MongoClient.
 * Triggers connection establishment and is used by Better Auth's mongodbAdapter.
 */
export function getSyncDb(): Db {
  void getMongoClient().catch(() => {});
  return getClientInstance().db(getMongoDbName());
}

async function ensurePartialPaymentIndexes(db: Db): Promise<void> {
  const payments = db.collection("payments");
  try {
    const existing = await payments.indexes();
    for (const field of ["gatewayOrderId", "gatewayPaymentId"] as const) {
      const idxName = `${field}_1`;
      const found = existing.find((idx) => idx.name === idxName);
      if (found && !found.partialFilterExpression) {
        await payments.dropIndex(idxName);
      }
    }
  } catch {
    // Collection may not exist yet; createIndex below will create it.
  }
}

/**
 * Ensures all application indexes exist (runs once per process).
 */
async function createApplicationIndexes(db: Db): Promise<void> {
  await ensurePartialPaymentIndexes(db);

  await Promise.all([
    // Better Auth manages `user` collection; ensure role/email indexes exist
    db.collection("users").createIndex({ email: 1 }, { unique: true, sparse: true }),
    db.collection("users").createIndex({ role: 1 }),
    db.collection("users").createIndex({ authUserId: 1 }, { unique: true, sparse: true }),

    db.collection("courses").createIndex({ slug: 1 }, { unique: true }),
    db.collection("courses").createIndex({ status: 1, language: 1, courseType: 1 }),
    db.collection("courses").createIndex({ isFeatured: 1, status: 1 }),

    db.collection("batches").createIndex({ batchCode: 1 }, { unique: true, sparse: true }),
    db.collection("batches").createIndex({ courseId: 1, status: 1 }),
    db.collection("batches").createIndex({ teacherId: 1 }),
    db.collection("batches").createIndex({ status: 1 }),

    db.collection("enrollments").createIndex({ batchId: 1, studentId: 1 }, { unique: true }),
    db.collection("enrollments").createIndex({ studentId: 1, enrollmentStatus: 1 }),
    db.collection("enrollments").createIndex({ courseId: 1 }),

    db.collection("payments").createIndex(
      { gatewayOrderId: 1 },
      { unique: true, partialFilterExpression: { gatewayOrderId: { $type: "string" } } }
    ),
    db.collection("payments").createIndex(
      { gatewayPaymentId: 1 },
      { unique: true, partialFilterExpression: { gatewayPaymentId: { $type: "string" } } }
    ),
    db.collection("payments").createIndex({ studentId: 1, createdAt: -1 }),
    db.collection("payments").createIndex({ paymentStatus: 1 }),

    db.collection("classSessions").createIndex({ batchId: 1, scheduledAt: 1 }),
    db.collection("classSessions").createIndex({ teacherId: 1, scheduledAt: 1 }),

    db.collection("demoBookings").createIndex({ email: 1, createdAt: -1 }),
    db.collection("demoBookings").createIndex({ status: 1 }),

    db.collection("assignments").createIndex({ batchId: 1, dueAt: 1 }),
    db.collection("assignments").createIndex({ teacherId: 1 }),

    db.collection("submissions").createIndex({ assignmentId: 1, studentId: 1 }, { unique: true }),
    db.collection("submissions").createIndex({ studentId: 1 }),

    db.collection("announcements").createIndex({ batchId: 1, createdAt: -1 }),
    db.collection("announcements").createIndex({ targetRole: 1, createdAt: -1 }),

    db.collection("notifications").createIndex({ userId: 1, isRead: 1, createdAt: -1 }),

    db.collection("auditLogs").createIndex({ actorId: 1, createdAt: -1 }),
    db.collection("auditLogs").createIndex({ action: 1, createdAt: -1 }),

    db.collection("emailOtps").createIndex({ email: 1 }, { unique: true }),
    db.collection("emailOtps").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),

    db.collection("attendance").createIndex({ sessionId: 1, studentId: 1 }, { unique: true }),
    db.collection("attendance").createIndex({ batchId: 1, studentId: 1 }),
    db.collection("attendance").createIndex({ teacherId: 1, submittedAt: -1 }),

    db.collection("attendanceCorrections").createIndex({ sessionId: 1, correctedAt: -1 }),
    db.collection("attendanceCorrections").createIndex({ attendanceId: 1 }),

    db.collection("learningMaterials").createIndex({ batchId: 1, createdAt: -1 }),
    db.collection("learningMaterials").createIndex({ teacherId: 1 }),
  ]);
}

/**
 * Returns the connected MongoDB Db instance and ensures indexes are initialized.
 */
export async function getDb(): Promise<Db> {
  const client = await getMongoClient();
  const db = client.db(getMongoDbName());

  if (!globalForMongo._mongoIndexesEnsured) {
    globalForMongo._mongoIndexesEnsured = createApplicationIndexes(db).catch((err) => {
      globalForMongo._mongoIndexesEnsured = undefined;
      console.error("Failed to create MongoDB indexes:", err);
    });
  }
  await globalForMongo._mongoIndexesEnsured;

  return db;
}
