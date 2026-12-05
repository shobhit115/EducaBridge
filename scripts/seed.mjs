import fs from "node:fs";
import path from "node:path";
import { MongoClient, ObjectId } from "mongodb";
import { hashPassword } from "better-auth/crypto";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) {
    return { envVars: {}, commentedAtlasUri: null };
  }

  const raw = fs.readFileSync(envPath, "utf8");
  const envVars = {};
  let commentedAtlasUri = null;

  for (const rawLine of raw.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith("#")) {
      const match = line.match(/^#\s*MONGODB_URI\s*=\s*(mongodb\+srv:\/\/.+)$/i);
      if (match) {
        commentedAtlasUri = match[1].trim().replace(/^["']|["']$/g, "");
      }
      continue;
    }

    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    const val = line.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
    if (key) {
      envVars[key] = val;
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }

  return { envVars, commentedAtlasUri };
}

function resolveMongoConnection() {
  const { commentedAtlasUri } = loadEnvLocal();
  const args = process.argv.slice(2);

  const uriArg = args.find((a) => a.startsWith("--uri="));
  const useAtlas = args.includes("--atlas");
  const reset = args.includes("--reset");

  let uri = process.env.SEED_MONGODB_URI?.trim() || process.env.MONGODB_URI?.trim();

  if (uriArg) {
    uri = uriArg.slice("--uri=".length).trim();
  } else if (useAtlas) {
    if (uri && uri.startsWith("mongodb+srv://")) {
      // Already Atlas
    } else if (commentedAtlasUri) {
      uri = commentedAtlasUri;
    } else {
      throw new Error(
        "Atlas URI not found. Pass --uri=\"mongodb+srv://...\" or add it in .env.local."
      );
    }
  }

  if (!uri) {
    throw new Error(
      "Missing MongoDB URI. Set MONGODB_URI in .env.local or pass --uri=\"...\"."
    );
  }

  const dbName = process.env.MONGODB_DB?.trim() || "educabridge";
  return { uri, dbName, reset };
}

async function ensureIndexes(db) {
  const payments = db.collection("payments");
  try {
    const existing = await payments.indexes();
    for (const field of ["gatewayOrderId", "gatewayPaymentId"]) {
      const idxName = `${field}_1`;
      const found = existing.find((idx) => idx.name === idxName);
      if (found && !found.partialFilterExpression) {
        await payments.dropIndex(idxName);
      }
    }
  } catch {
    // ignore if collection doesn't exist yet
  }

  await Promise.all([
    db.collection("users").createIndex({ email: 1 }, { unique: true, sparse: true }),
    db.collection("users").createIndex({ authUserId: 1 }, { unique: true, sparse: true }),
    db.collection("courses").createIndex({ slug: 1 }, { unique: true }),
    db.collection("batches").createIndex({ batchCode: 1 }, { unique: true, sparse: true }),
    db.collection("enrollments").createIndex({ batchId: 1, studentId: 1 }, { unique: true }),
    db.collection("payments").createIndex(
      { gatewayOrderId: 1 },
      { unique: true, partialFilterExpression: { gatewayOrderId: { $type: "string" } } }
    ),
    db.collection("payments").createIndex(
      { gatewayPaymentId: 1 },
      { unique: true, partialFilterExpression: { gatewayPaymentId: { $type: "string" } } }
    ),
    db.collection("submissions").createIndex({ assignmentId: 1, studentId: 1 }, { unique: true }),
    db.collection("attendance").createIndex({ sessionId: 1, studentId: 1 }, { unique: true }),
  ]);
}

async function upsertDemoUser(db, userData, hashedPassword) {
  const now = new Date();
  const email = userData.email.toLowerCase();

  let authUser = await db.collection("user").findOne({ email });
  if (!authUser) {
    const authUserId = new ObjectId();
    await db.collection("user").insertOne({
      _id: authUserId,
      name: userData.fullName,
      email,
      emailVerified: true,
      role: userData.role,
      createdAt: now,
      updatedAt: now,
    });
    authUser = { _id: authUserId };
  } else {
    await db.collection("user").updateOne(
      { _id: authUser._id },
      { $set: { name: userData.fullName, role: userData.role, updatedAt: now } }
    );
  }

  const authUserIdStr = authUser._id.toHexString();
  const existingAccount = await db.collection("account").findOne({
    userId: authUser._id,
    providerId: "credential",
  });

  if (!existingAccount) {
    await db.collection("account").insertOne({
      accountId: authUserIdStr,
      providerId: "credential",
      userId: authUser._id,
      password: hashedPassword,
      createdAt: now,
      updatedAt: now,
    });
  } else {
    await db.collection("account").updateOne(
      { _id: existingAccount._id },
      { $set: { password: hashedPassword, updatedAt: now } }
    );
  }

  const existingProfile = await db.collection("users").findOne({ email });
  if (!existingProfile) {
    const profileId = new ObjectId();
    await db.collection("users").insertOne({
      _id: profileId,
      authUserId: authUserIdStr,
      fullName: userData.fullName,
      email,
      phone: userData.phone,
      preferredLanguage: userData.preferredLanguage,
      role: userData.role,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });
    return profileId;
  } else {
    await db.collection("users").updateOne(
      { _id: existingProfile._id },
      {
        $set: {
          authUserId: authUserIdStr,
          fullName: userData.fullName,
          phone: userData.phone,
          preferredLanguage: userData.preferredLanguage,
          role: userData.role,
          isActive: true,
          updatedAt: now,
        },
      }
    );
    return existingProfile._id;
  }
}

async function seed() {
  const { uri, dbName, reset } = resolveMongoConnection();
  const maskedUri = uri.replace(/\/\/([^:]+):([^@]+)@/, "//$1:****@");
  console.log(`Connecting to MongoDB: ${maskedUri} (db: ${dbName})`);

  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db(dbName);

  try {
    await ensureIndexes(db);

    if (reset) {
      console.log("--reset specified: clearing demo collections...");
      await Promise.all([
        db.collection("attendance").deleteMany({}),
        db.collection("attendanceCorrections").deleteMany({}),
        db.collection("learningMaterials").deleteMany({}),
        db.collection("submissions").deleteMany({}),
        db.collection("assignments").deleteMany({}),
        db.collection("classSessions").deleteMany({}),
        db.collection("announcements").deleteMany({}),
        db.collection("notifications").deleteMany({}),
        db.collection("payments").deleteMany({}),
        db.collection("enrollments").deleteMany({}),
        db.collection("batches").deleteMany({}),
        db.collection("courses").deleteMany({}),
        db.collection("demoBookings").deleteMany({}),
        db.collection("users").deleteMany({ email: /\.demo$/ }),
        db.collection("user").deleteMany({ email: /\.demo$/ }),
      ]);
    }

    const now = new Date();
    const dayMs = 24 * 60 * 60 * 1000;
    const hashedPassword = await hashPassword("Password123!");

    // 1. Seed Teachers & Students
    const camilleId = await upsertDemoUser(
      db,
      {
        fullName: "Camille Laurent",
        email: "camille.laurent@educabridge.demo",
        phone: "+91 98765 11001",
        preferredLanguage: "French",
        role: "teacher",
      },
      hashedPassword
    );

    const lucasId = await upsertDemoUser(
      db,
      {
        fullName: "Lucas Weber",
        email: "lucas.weber@educabridge.demo",
        phone: "+91 98765 11002",
        preferredLanguage: "German",
        role: "teacher",
      },
      hashedPassword
    );

    const aaravId = await upsertDemoUser(
      db,
      {
        fullName: "Aarav Sharma",
        email: "aarav.sharma@educabridge.demo",
        phone: "+91 98111 22001",
        preferredLanguage: "French",
        role: "student",
      },
      hashedPassword
    );

    const priyaId = await upsertDemoUser(
      db,
      {
        fullName: "Priya Nair",
        email: "priya.nair@educabridge.demo",
        phone: "+91 98111 22002",
        preferredLanguage: "German",
        role: "student",
      },
      hashedPassword
    );

    const rohanId = await upsertDemoUser(
      db,
      {
        fullName: "Rohan Mehta",
        email: "rohan.mehta@educabridge.demo",
        phone: "+91 98111 22003",
        preferredLanguage: "English",
        role: "student",
      },
      hashedPassword
    );

    const ananyaId = await upsertDemoUser(
      db,
      {
        fullName: "Ananya Iyer",
        email: "ananya.iyer@educabridge.demo",
        phone: "+91 98111 22004",
        preferredLanguage: "French",
        role: "student",
      },
      hashedPassword
    );

    console.log("Seeded teachers (2) and students (4).");

    // 2. Seed Courses
    const courseDefs = [
      {
        slug: "french-a1-foundation",
        title: "French A1 Foundation",
        subtitle: "Build everyday French fluency from scratch with DELF-aligned speaking practice.",
        description:
          "Master foundational French pronunciation, core grammar, and real-world conversation in small interactive cohorts led by certified instructors.",
        language: "French",
        level: "A1 Beginner",
        courseType: "cohort",
        basePrice: 8999,
        registrationFee: 500,
        currency: "INR",
        durationWeeks: 10,
        sessionsPerWeek: 3,
        sessionDurationMinutes: 60,
        maxBatchSize: 15,
        status: "published",
        isFeatured: true,
        highlights: [
          "Live 3x/week interactive classes",
          "DELF A1 mock speaking assessments",
          "Curated audio & grammar workbooks",
        ],
        curriculum: [
          { week: 1, title: "Greetings, Phonetics & Introductions", topics: ["Alphabet & nasal vowels", "Self-introductions"] },
          { week: 2, title: "Daily Routine & Present Tense", topics: ["-ER verbs", "Telling time & schedules"] },
          { week: 3, title: "Cafes, Travel & Directions", topics: ["Ordering food", "Asking for directions"] },
        ],
      },
      {
        slug: "german-a1-a2-intensive",
        title: "German A1–A2 Intensive",
        subtitle: "Fast-track Goethe-aligned German for study abroad and engineering careers.",
        description:
          "Structured German program covering A1 and A2 milestones with live speaking drills, case mastery, and exam prep.",
        language: "German",
        level: "A1–A2",
        courseType: "cohort",
        basePrice: 12499,
        registrationFee: 500,
        currency: "INR",
        durationWeeks: 14,
        sessionsPerWeek: 3,
        sessionDurationMinutes: 60,
        maxBatchSize: 12,
        status: "published",
        isFeatured: true,
        highlights: [
          "Goethe A1 & A2 exam preparation",
          "Small cohort speaking drills",
          "Weekly writing & grammar feedback",
        ],
        curriculum: [
          { week: 1, title: "Pronunciation & Basic Sentence Structure", topics: ["Verb-second rule", "Numbers & dates"] },
          { week: 2, title: "Nominative & Accusative Cases", topics: ["Articles & pronouns", "Everyday dialogues"] },
        ],
      },
      {
        slug: "ielts-academic-mastery",
        title: "IELTS Academic 8+ Mastery",
        subtitle: "Targeted band-8+ coaching across Listening, Reading, Writing, and Speaking.",
        description:
          "Intensive IELTS preparation with scored essay reviews, 1-on-1 speaking mocks, and timed section strategies.",
        language: "English",
        level: "B2–C1",
        courseType: "exam_prep",
        basePrice: 7499,
        registrationFee: 0,
        currency: "INR",
        durationWeeks: 6,
        sessionsPerWeek: 3,
        sessionDurationMinutes: 75,
        maxBatchSize: 15,
        status: "published",
        isFeatured: true,
        highlights: [
          "8 graded Writing Task 1 & 2 reviews",
          "Live Speaking Part 1–3 simulations",
          "Full-length timed mock tests",
        ],
        curriculum: [
          { week: 1, title: "Reading Skimming & Academic Writing Task 1", topics: ["Data trends", "True/False/Not Given"] },
          { week: 2, title: "Task 2 Argumentative Essays & Speaking Fluency", topics: ["Cohesion", "Lexical resource"] },
        ],
      },
      {
        slug: "spoken-english-fluency",
        title: "Spoken English & Career Fluency",
        subtitle: "Confident workplace communication, presentations, and interview readiness.",
        description:
          "Practical speaking-first program focused on clarity, pronunciation, storytelling, and professional meetings.",
        language: "English",
        level: "Intermediate",
        courseType: "cohort",
        basePrice: 5999,
        registrationFee: 0,
        currency: "INR",
        durationWeeks: 8,
        sessionsPerWeek: 2,
        sessionDurationMinutes: 60,
        maxBatchSize: 15,
        status: "published",
        isFeatured: false,
        highlights: [
          "Mock interviews & presentation clinics",
          "Pronunciation & intonation coaching",
        ],
        curriculum: [
          { week: 1, title: "Clarity & Structured Thinking", topics: ["STAR framework", "Active listening"] },
        ],
      },
      {
        slug: "spanish-b1-conversation",
        title: "Spanish B1 Conversation Club",
        subtitle: "Draft upcoming cohort for intermediate Spanish speakers.",
        description:
          "Conversational fluency and cultural immersion for learners who have completed A2 Spanish.",
        language: "Spanish",
        level: "B1 Intermediate",
        courseType: "cohort",
        basePrice: 7999,
        registrationFee: 0,
        currency: "INR",
        durationWeeks: 8,
        sessionsPerWeek: 2,
        sessionDurationMinutes: 60,
        maxBatchSize: 12,
        status: "draft",
        isFeatured: false,
        highlights: ["Native-level conversation prompts"],
        curriculum: [],
      },
    ];

    const courseMap = new Map();
    for (const c of courseDefs) {
      const res = await db.collection("courses").findOneAndUpdate(
        { slug: c.slug },
        {
          $set: { ...c, updatedAt: now },
          $setOnInsert: { createdAt: now },
        },
        { upsert: true, returnDocument: "after" }
      );
      courseMap.set(c.slug, res);
    }
    console.log("Seeded courses (5).");

    // 3. Seed Batches
    const batchDefs = [
      {
        batchCode: "FR-A1-DEMO",
        batchName: "French A1 Evening Cohort",
        courseSlug: "french-a1-foundation",
        teacherId: camilleId,
        language: "French",
        level: "A1 Beginner",
        scheduleDays: ["Mon", "Wed", "Fri"],
        scheduleTime: "7:00 PM IST",
        timezone: "Asia/Kolkata",
        startDate: new Date(now.getTime() - 14 * dayMs),
        endDate: new Date(now.getTime() + 56 * dayMs),
        capacity: 15,
        enrolledCount: 2,
        status: "open",
        meetingUrl: "https://meet.educabridge.demo/fr-a1-evening",
      },
      {
        batchCode: "DE-A1-DEMO",
        batchName: "German A1–A2 Weekend & Evening",
        courseSlug: "german-a1-a2-intensive",
        teacherId: lucasId,
        language: "German",
        level: "A1–A2",
        scheduleDays: ["Tue", "Thu", "Sat"],
        scheduleTime: "6:30 PM IST",
        timezone: "Asia/Kolkata",
        startDate: new Date(now.getTime() - 10 * dayMs),
        endDate: new Date(now.getTime() + 80 * dayMs),
        capacity: 12,
        enrolledCount: 2,
        status: "open",
        meetingUrl: "https://meet.educabridge.demo/de-a1-intensive",
      },
      {
        batchCode: "IELTS-DEMO",
        batchName: "IELTS Academic Fast-Track",
        courseSlug: "ielts-academic-mastery",
        teacherId: camilleId,
        language: "English",
        level: "B2–C1",
        scheduleDays: ["Mon", "Thu"],
        scheduleTime: "8:15 PM IST",
        timezone: "Asia/Kolkata",
        startDate: new Date(now.getTime() - 7 * dayMs),
        endDate: new Date(now.getTime() + 35 * dayMs),
        capacity: 15,
        enrolledCount: 2,
        status: "open",
        meetingUrl: "https://meet.educabridge.demo/ielts-mastery",
      },
      {
        batchCode: "ENG-FLU-DEMO",
        batchName: "Spoken English Morning Batch",
        courseSlug: "spoken-english-fluency",
        teacherId: lucasId,
        language: "English",
        level: "Intermediate",
        scheduleDays: ["Wed", "Sat"],
        scheduleTime: "9:00 AM IST",
        timezone: "Asia/Kolkata",
        startDate: new Date(now.getTime() + 7 * dayMs),
        endDate: new Date(now.getTime() + 63 * dayMs),
        capacity: 15,
        enrolledCount: 0,
        status: "open",
        meetingUrl: "https://meet.educabridge.demo/eng-fluency",
      },
    ];

    const batchMap = new Map();
    for (const b of batchDefs) {
      const course = courseMap.get(b.courseSlug);
      const { courseSlug, ...rest } = b;
      const res = await db.collection("batches").findOneAndUpdate(
        { batchCode: b.batchCode },
        {
          $set: {
            ...rest,
            courseId: course._id,
            updatedAt: now,
          },
          $setOnInsert: { createdAt: now },
        },
        { upsert: true, returnDocument: "after" }
      );
      batchMap.set(b.batchCode, { ...res, courseTitle: course.title, teacherId: b.teacherId });
    }
    console.log("Seeded batches (4).");

    // 4. Seed Enrollments & Razorpay Payments
    const enrollmentPairs = [
      { studentId: aaravId, batchCode: "FR-A1-DEMO", amount: 9499, orderSuffix: "001" },
      { studentId: ananyaId, batchCode: "FR-A1-DEMO", amount: 9499, orderSuffix: "002" },
      { studentId: priyaId, batchCode: "DE-A1-DEMO", amount: 12999, orderSuffix: "003" },
      { studentId: aaravId, batchCode: "DE-A1-DEMO", amount: 12999, orderSuffix: "004" },
      { studentId: rohanId, batchCode: "IELTS-DEMO", amount: 7499, orderSuffix: "005" },
      { studentId: priyaId, batchCode: "IELTS-DEMO", amount: 7499, orderSuffix: "006" },
    ];

    for (const item of enrollmentPairs) {
      const batch = batchMap.get(item.batchCode);
      const orderId = `order_demo_${item.batchCode}_${item.orderSuffix}`;
      const paymentId = `pay_demo_${item.batchCode}_${item.orderSuffix}`;

      const paymentDoc = await db.collection("payments").findOneAndUpdate(
        { gatewayOrderId: orderId },
        {
          $set: {
            studentId: item.studentId,
            courseId: batch.courseId,
            batchId: batch._id,
            amount: item.amount,
            currency: "INR",
            gateway: "razorpay",
            gatewayOrderId: orderId,
            gatewayPaymentId: paymentId,
            paymentStatus: "captured",
            paymentMethod: "upi",
            verifiedAt: new Date(now.getTime() - 10 * dayMs),
            updatedAt: now,
          },
          $setOnInsert: { createdAt: new Date(now.getTime() - 10 * dayMs) },
        },
        { upsert: true, returnDocument: "after" }
      );

      await db.collection("enrollments").findOneAndUpdate(
        { batchId: batch._id, studentId: item.studentId },
        {
          $set: {
            courseId: batch.courseId,
            paymentId: paymentDoc._id,
            enrollmentStatus: "active",
            paymentStatus: "paid",
            progressPercent: 35,
            enrolledAt: new Date(now.getTime() - 10 * dayMs),
            updatedAt: now,
          },
          $setOnInsert: { createdAt: new Date(now.getTime() - 10 * dayMs) },
        },
        { upsert: true }
      );
    }
    console.log("Seeded enrollments & Razorpay payments (6).");

    // 5. Seed Class Sessions (completed + upcoming)
    const sessionDefs = [
      {
        batchCode: "FR-A1-DEMO",
        title: "Lesson 1: French Phonetics & Greetings",
        topic: "Nasal vowels, Bonjour/Bonsoir, formal vs informal",
        scheduledAt: new Date(now.getTime() - 5 * dayMs),
        durationMinutes: 60,
        status: "completed",
        attendanceStatus: "submitted",
        attendanceSubmittedBy: camilleId,
        attendanceSubmittedAt: new Date(now.getTime() - 5 * dayMs + 3600000),
      },
      {
        batchCode: "FR-A1-DEMO",
        title: "Lesson 2: Present Tense -ER Verbs",
        topic: "Parler, habiter, aimer & daily routine",
        scheduledAt: new Date(now.getTime() - 2 * dayMs),
        durationMinutes: 60,
        status: "completed",
        attendanceStatus: "submitted",
        attendanceSubmittedBy: camilleId,
        attendanceSubmittedAt: new Date(now.getTime() - 2 * dayMs + 3600000),
      },
      {
        batchCode: "FR-A1-DEMO",
        title: "Lesson 3: Ordering at a Parisian Café",
        topic: "Polite requests, numbers & menu vocabulary",
        scheduledAt: new Date(now.getTime() + 1 * dayMs),
        durationMinutes: 60,
        status: "scheduled",
        attendanceStatus: "pending",
      },
      {
        batchCode: "DE-A1-DEMO",
        title: "Module 1: German Alphabet & Verb-Second Rule",
        topic: "Umlauts, eszett, and declarative word order",
        scheduledAt: new Date(now.getTime() - 3 * dayMs),
        durationMinutes: 60,
        status: "completed",
        attendanceStatus: "submitted",
        attendanceSubmittedBy: lucasId,
        attendanceSubmittedAt: new Date(now.getTime() - 3 * dayMs + 3600000),
      },
      {
        batchCode: "DE-A1-DEMO",
        title: "Module 2: Nominative & Accusative Articles",
        topic: "der/die/das vs den/die/das in context",
        scheduledAt: new Date(now.getTime() + 2 * dayMs),
        durationMinutes: 60,
        status: "scheduled",
        attendanceStatus: "pending",
      },
      {
        batchCode: "IELTS-DEMO",
        title: "Workshop 1: Academic Writing Task 1 Trends",
        topic: "Line graphs, comparisons & cohesive devices",
        scheduledAt: new Date(now.getTime() - 1 * dayMs),
        durationMinutes: 75,
        status: "completed",
        attendanceStatus: "pending",
      },
      {
        batchCode: "IELTS-DEMO",
        title: "Workshop 2: Speaking Part 2 Cue Cards",
        topic: "2-minute structuring & lexical range",
        scheduledAt: new Date(now.getTime() + 3 * dayMs),
        durationMinutes: 75,
        status: "scheduled",
        attendanceStatus: "pending",
      },
    ];

    const sessionMap = new Map();
    for (const s of sessionDefs) {
      const batch = batchMap.get(s.batchCode);
      const { batchCode, ...rest } = s;
      const res = await db.collection("classSessions").findOneAndUpdate(
        { batchId: batch._id, title: s.title },
        {
          $set: {
            ...rest,
            batchId: batch._id,
            courseId: batch.courseId,
            teacherId: batch.teacherId,
            timezone: "Asia/Kolkata",
            meetingUrl: batch.meetingUrl,
            updatedAt: now,
          },
          $setOnInsert: { createdAt: now },
        },
        { upsert: true, returnDocument: "after" }
      );
      sessionMap.set(s.title, res);
    }
    console.log("Seeded class sessions (7).");

    // 6. Seed Attendance Records for submitted sessions
    const attendanceDefs = [
      {
        sessionTitle: "Lesson 1: French Phonetics & Greetings",
        studentId: aaravId,
        status: "present",
        remarks: "Excellent pronunciation on nasal vowels",
      },
      {
        sessionTitle: "Lesson 1: French Phonetics & Greetings",
        studentId: ananyaId,
        status: "present",
      },
      {
        sessionTitle: "Lesson 2: Present Tense -ER Verbs",
        studentId: aaravId,
        status: "late",
        remarks: "Joined 8 minutes after start",
      },
      {
        sessionTitle: "Lesson 2: Present Tense -ER Verbs",
        studentId: ananyaId,
        status: "present",
      },
      {
        sessionTitle: "Module 1: German Alphabet & Verb-Second Rule",
        studentId: priyaId,
        status: "present",
      },
      {
        sessionTitle: "Module 1: German Alphabet & Verb-Second Rule",
        studentId: aaravId,
        status: "excused",
        remarks: "Notified teacher in advance",
      },
    ];

    for (const a of attendanceDefs) {
      const sess = sessionMap.get(a.sessionTitle);
      await db.collection("attendance").findOneAndUpdate(
        { sessionId: sess._id, studentId: a.studentId },
        {
          $set: {
            batchId: sess.batchId,
            courseId: sess.courseId,
            teacherId: sess.teacherId,
            status: a.status,
            remarks: a.remarks,
            markedAt: sess.attendanceSubmittedAt || now,
            submittedAt: sess.attendanceSubmittedAt || now,
            updatedAt: now,
          },
          $setOnInsert: { createdAt: now },
        },
        { upsert: true }
      );
    }
    console.log("Seeded attendance records (6).");

    // 7. Seed Assignments & Submissions
    const frBatch = batchMap.get("FR-A1-DEMO");
    const deBatch = batchMap.get("DE-A1-DEMO");
    const ieltsBatch = batchMap.get("IELTS-DEMO");

    const assignmentDefs = [
      {
        batchId: frBatch._id,
        courseId: frBatch.courseId,
        teacherId: camilleId,
        title: "Self-Introduction Audio & Script (A1)",
        description: "Write a 6-sentence French self-introduction and include your daily routine verbs.",
        assignedAt: new Date(now.getTime() - 4 * dayMs),
        dueAt: new Date(now.getTime() + 3 * dayMs),
        maxScore: 20,
      },
      {
        batchId: deBatch._id,
        courseId: deBatch.courseId,
        teacherId: lucasId,
        title: "Nominative & Accusative Practice Sheet",
        description: "Complete 15 fill-in-the-blank sentences with der/die/das/den.",
        assignedAt: new Date(now.getTime() - 2 * dayMs),
        dueAt: new Date(now.getTime() + 4 * dayMs),
        maxScore: 25,
      },
      {
        batchId: ieltsBatch._id,
        courseId: ieltsBatch.courseId,
        teacherId: camilleId,
        title: "IELTS Writing Task 1: Renewable Energy Chart",
        description: "Write a 170-word academic summary comparing 2015–2025 trends.",
        assignedAt: new Date(now.getTime() - 1 * dayMs),
        dueAt: new Date(now.getTime() + 5 * dayMs),
        maxScore: 9,
      },
    ];

    const assignmentDocs = [];
    for (const asg of assignmentDefs) {
      const doc = await db.collection("assignments").findOneAndUpdate(
        { batchId: asg.batchId, title: asg.title },
        {
          $set: { ...asg, updatedAt: now },
          $setOnInsert: { createdAt: now },
        },
        { upsert: true, returnDocument: "after" }
      );
      assignmentDocs.push(doc);
    }

    await db.collection("submissions").findOneAndUpdate(
      { assignmentId: assignmentDocs[0]._id, studentId: aaravId },
      {
        $set: {
          batchId: frBatch._id,
          content: "Bonjour ! Je m'appelle Aarav. J'habite à Bengaluru et j'étudie le français.",
          status: "reviewed",
          score: 19,
          feedback: "Great sentence flow and accurate accents!",
          submittedAt: new Date(now.getTime() - 1 * dayMs),
          reviewedAt: now,
          updatedAt: now,
        },
        $setOnInsert: { createdAt: now },
      },
      { upsert: true }
    );
    console.log("Seeded assignments (3) & submissions (1).");

    // 8. Seed Learning Materials
    const materialDefs = [
      {
        batchId: frBatch._id,
        courseId: frBatch.courseId,
        teacherId: camilleId,
        title: "French A1 Phonetics & Nasal Vowels Deck",
        description: "Slides and pronunciation reference sheet from Lesson 1.",
        type: "slides",
        url: "https://docs.educabridge.demo/french-a1-phonetics.pdf",
      },
      {
        batchId: deBatch._id,
        courseId: deBatch.courseId,
        teacherId: lucasId,
        title: "German Cases Quick Reference PDF",
        description: "Cheat sheet for Nominative and Accusative articles.",
        type: "pdf",
        url: "https://docs.educabridge.demo/german-cases-guide.pdf",
      },
    ];

    for (const m of materialDefs) {
      await db.collection("learningMaterials").findOneAndUpdate(
        { batchId: m.batchId, title: m.title },
        {
          $set: { ...m, updatedAt: now },
          $setOnInsert: { createdAt: now },
        },
        { upsert: true }
      );
    }
    console.log("Seeded learning materials (2).");

    // 9. Seed Announcements & Notifications
    await db.collection("announcements").findOneAndUpdate(
      { title: "Welcome to EducaBridge Winter Term 2026" },
      {
        $set: {
          body: "Check your My Schedule and Attendance tabs regularly. Reach out to your cohort instructor for any session doubts.",
          targetRole: "all",
          isPinned: true,
          status: "published",
          publishedAt: now,
          updatedAt: now,
        },
        $setOnInsert: { createdAt: now },
      },
      { upsert: true }
    );

    await db.collection("announcements").findOneAndUpdate(
      { title: "French A1 Oral Practice Clinic This Friday", batchId: frBatch._id },
      {
        $set: {
          body: "Please review your -ER verb flashcards before Friday's live speaking breakout.",
          targetRole: "student",
          batchId: frBatch._id,
          isPinned: false,
          status: "published",
          publishedAt: now,
          updatedAt: now,
        },
        $setOnInsert: { createdAt: now },
      },
      { upsert: true }
    );

    await db.collection("notifications").findOneAndUpdate(
      { userId: aaravId, title: "Attendance Marked: Lesson 1" },
      {
        $set: {
          message: "Your attendance for Lesson 1: French Phonetics & Greetings was marked as Present.",
          channel: "in_app",
          isRead: false,
          link: "/student/attendance",
          updatedAt: now,
        },
        $setOnInsert: { createdAt: now },
      },
      { upsert: true }
    );

    await db.collection("notifications").findOneAndUpdate(
      { userId: camilleId, title: "1 Pending Attendance Session" },
      {
        $set: {
          message: "Workshop 1: Academic Writing Task 1 Trends is awaiting attendance submission.",
          channel: "in_app",
          isRead: false,
          link: "/teacher/attendance",
          updatedAt: now,
        },
        $setOnInsert: { createdAt: now },
      },
      { upsert: true }
    );

    // 10. Seed Demo Bookings
    await db.collection("demoBookings").findOneAndUpdate(
      { email: "kabir.verma@example.com" },
      {
        $set: {
          fullName: "Kabir Verma",
          phone: "+91 98200 55441",
          language: "French",
          level: "Beginner",
          preferredTime: "Weekday Evenings",
          status: "new",
          updatedAt: now,
        },
        $setOnInsert: { createdAt: now },
      },
      { upsert: true }
    );

    console.log("\nSeeding complete!");
    console.log("Demo credentials (password: Password123!):");
    console.log("  Teacher: camille.laurent@educabridge.demo");
    console.log("  Teacher: lucas.weber@educabridge.demo");
    console.log("  Student: aarav.sharma@educabridge.demo");
    console.log("  Student: priya.nair@educabridge.demo");
    console.log("  Student: rohan.mehta@educabridge.demo");
    console.log("  Student: ananya.iyer@educabridge.demo");
  } finally {
    await client.close();
  }
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
