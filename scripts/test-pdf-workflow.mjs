import { randomBytes, scryptSync } from "node:crypto";
import { readFile, rm, writeFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import path from "node:path";
import pg from "pg";

const { Pool } = pg;
const baseUrl = process.env.DATABASE_URL ?? process.env.SQL_URI;
if (!baseUrl) throw new Error("Set DATABASE_URL or SQL_URI before running the PDF workflow tests.");
const schema = `fieldshare_pdf_test_${Date.now()}_${randomBytes(3).toString("hex")}`;
const rootPool = new Pool({ connectionString: baseUrl, max: 2 });
const testUrl = new URL(baseUrl);
testUrl.searchParams.set("options", `-c search_path=${schema},public`);
const testPool = new Pool({ connectionString: testUrl.toString(), max: 2 });
const port = 3215 + Math.floor(Math.random() * 2000);
const testDistDir = `.next-pdf-workflow-${process.pid}`;
const tsconfigPath = new URL("../tsconfig.json", import.meta.url);
const nextEnvPath = new URL("../next-env.d.ts", import.meta.url);
const originalTsconfig = await readFile(tsconfigPath);
const originalNextEnv = await readFile(nextEnvPath);
const base = `http://127.0.0.1:${port}`;
let server;
let passed = 0;
const temporaryUploads = [];

function check(ok, label, detail = "") {
  if (!ok) throw new Error(`${label}${detail ? `: ${detail}` : ""}`);
  passed++;
  console.log(`PASS ${label}`);
}

async function api(path, { method = "GET", body, cookie } = {}) {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...(cookie ? { Cookie: cookie } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const setCookie = response.headers.get("set-cookie")?.split(";")[0] ?? cookie;
  const contentType = response.headers.get("content-type") ?? "";
  const data = contentType.includes("json") ? await response.json() : await response.text();
  return { response, data, cookie: setCookie };
}

async function expectApi(path, options, status = 200, label = path) {
  const result = await api(path, options);
  check(
    result.response.status === status,
    label,
    `expected ${status}, got ${result.response.status} ${JSON.stringify(result.data).slice(0, 240)}`,
  );
  return result;
}

async function waitForServer() {
  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) throw new Error(`Next dev exited (${server.exitCode}).`);
    try {
      await fetch(base);
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
  throw new Error("Next dev did not start within 90 seconds.");
}

async function run() {
  await rootPool.query(`CREATE SCHEMA "${schema}"`);
  const client = await rootPool.connect();
  try {
    await client.query(`SET search_path TO "${schema}", public`);
    await client.query({
      text: await readFile(new URL("../model/schema.sql", import.meta.url), "utf8"),
      queryMode: "simple",
    });
    const upgrade = await readFile(new URL("../model/upgrade.sql", import.meta.url), "utf8");
    await client.query({ text: upgrade, queryMode: "simple" });
    await client.query({ text: upgrade, queryMode: "simple" });
    const salt = randomBytes(16).toString("hex");
    const password = "TestAdmin!2026";
    const hash = `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
    await client.query("INSERT INTO users (full_name,email,password_hash,role) VALUES ($1,$2,$3,'admin')", [
      "PDF Workflow Admin",
      "pdf-admin@fieldshare.test",
      hash,
    ]);
  } finally {
    client.release();
  }

  server = spawn(
    process.execPath,
    ["node_modules/next/dist/bin/next", "dev", "--hostname", "0.0.0.0", "--port", String(port)],
    {
      cwd: process.cwd(),
      env: {
        ...process.env,
        DATABASE_URL: testUrl.toString(),
        FIELDSHARE_TEST_DIST_DIR: testDistDir,
        TWILIO_ACCOUNT_SID: "",
        TWILIO_AUTH_TOKEN: "",
        TWILIO_WHATSAPP_NUMBER: "",
      },
      stdio: "inherit",
    },
  );
  await waitForServer();

  const adminLogin = await expectApi(
    "/api/auth/login",
    { method: "POST", body: { email: "pdf-admin@fieldshare.test", password: "TestAdmin!2026" } },
    200,
    "Admin login",
  );
  const admin = adminLogin.cookie;
  check(adminLogin.data.role === "admin" && Boolean(admin), "Admin role session created");

  const farmerSignup = await expectApi(
    "/api/auth/register?role=farmer",
    {
      method: "POST",
      body: {
        fullName: "PDF Test Farmer",
        email: "pdf-farmer@fieldshare.test",
        phone: "7000000001",
        password: "TestFarmer!2026",
        village: "Test Village",
        farmName: "Test Farm",
      },
    },
    201,
    "Farmer signup role from search parameter",
  );
  const farmer = farmerSignup.cookie;
  check(farmerSignup.data.role === "farmer" && Boolean(farmer), "Farmer account and session created");
  const farmerBookings = await expectApi(
    "/api/bookings",
    { cookie: farmer },
    200,
    "Farmer booking list access",
  );
  check(
    Array.isArray(farmerBookings.data) && farmerBookings.data.length === 0,
    "Farmer booking list is scoped to own records",
  );
  await expectApi("/api/finance", { cookie: farmer }, 403, "Farmer cannot access admin finance");

  const farmerRow = await testPool.query("SELECT id FROM farmers WHERE phone=$1", ["7000000001"]);
  const farmerId = Number(farmerRow.rows[0].id);
  await expectApi(
    "/api/farmers",
    {
      method: "PATCH",
      cookie: admin,
      body: {
        id: farmerId,
        fullName: "Updated PDF Farmer",
        phone: "7000000001",
        village: "Test Village",
        farmName: "Test Farm Updated",
      },
    },
    200,
    "Edit farmer profile",
  );
  const editedFarmer = await testPool.query("SELECT farm_name FROM farmers WHERE id=$1", [farmerId]);
  check(editedFarmer.rows[0].farm_name === "Test Farm Updated", "Farmer edit is saved in PostgreSQL");
  const field = await expectApi(
    "/api/fields",
    {
      method: "POST",
      cookie: farmer,
      body: { name: "North Test Field", village: "Test Village", areaAcres: 4, crop: "Soybean" },
    },
    201,
    "Save reusable field in acres",
  );
  const fieldId = Number(field.data.id);
  check(Number.isInteger(fieldId), "Field id returned");

  const operator = await expectApi(
    "/api/Worker",
    {
      method: "POST",
      cookie: admin,
      body: {
        Name: "PDF Test Operator",
        Role: "Machine Operator",
        Phone: "7000000002",
        Salary: 20000,
        joinDate: "2025-01-01",
      },
    },
    201,
    "Create operator",
  );
  const operatorId = Number(operator.data.data.worker_id);

  async function machine(name, category, rates) {
    const result = await expectApi(
      "/api/equipment",
      { method: "POST", cookie: admin, body: { name, category, location: "Test Depot", ...rates } },
      201,
      `Register ${name}`,
    );
    return Number(result.data.id);
  }
  const drillId = await machine("PDF Seed Drill", "Seed Drill", { acreRate: 900 });
  const sprayerId = await machine("PDF Battery Sprayer", "Small Tools - Sprayer", {
    dailyRate: 300,
    depositAmount: 1000,
  });
  const combineId = await machine("PDF Combine Harvester", "Combine Harvester", { acreRate: 2000 });
  const reaperId = await machine("PDF Straw Reaper", "Straw Reaper", { acreRate: 900 });
  const serviceId = await machine("PDF Service Tractor", "Tractor + Rotavator", { hourlyRate: 1000 });
  await expectApi(
    "/api/equipment",
    { method: "PATCH", cookie: admin, body: { id: sprayerId, status: "unavailable" } },
    200,
    "Block unavailable small tool",
  );
  const date = (offset) => {
    const value = new Date();
    value.setUTCDate(value.getUTCDate() + offset);
    return value.toISOString().slice(0, 10);
  };
  const tomorrow = date(1);
  const dayAfter = date(2);
  const yesterday = date(-1);
  const unavailableBooking = await api("/api/bookings", {
    method: "POST",
    cookie: farmer,
    body: { equipmentId: sprayerId, startDate: tomorrow, endDate: tomorrow, rateUnit: "day" },
  });
  check(unavailableBooking.response.status === 409, "Unavailable machine cannot be booked");
  await expectApi(
    "/api/equipment",
    { method: "PATCH", cookie: admin, body: { id: sprayerId, status: "available" } },
    200,
    "Return tool to available fleet",
  );

  async function booking(equipmentId, data, label) {
    const result = await expectApi(
      "/api/bookings",
      {
        method: "POST",
        cookie: farmer,
        body: {
          equipmentId,
          fieldId,
          startDate: tomorrow,
          endDate: tomorrow,
          source: "missed_call",
          ...data,
        },
      },
      201,
      label,
    );
    return result.data;
  }
  async function review(id, action = "approve") {
    return expectApi(
      "/api/bookings",
      { method: "PATCH", cookie: admin, body: { bookingId: id, action } },
      200,
      `Booking ${action}`,
    );
  }
  async function allocate(id, equipmentId, operator, startTime, durationHours = 3, travelMinutes = 20) {
    return api("/api/bookings", {
      method: "PATCH",
      cookie: admin,
      body: {
        bookingId: id,
        equipmentId,
        operatorId: operator,
        startDate: tomorrow,
        endDate: tomorrow,
        startTime,
        durationHours,
        travelMinutes,
      },
    });
  }

  const first = await booking(
    drillId,
    { rateUnit: "acre", areaAcres: 3, agreedRate: 900, groupName: "Village group" },
    "Record missed-call booking and group rate",
  );
  check(
    first.source === "missed_call" &&
      first.group_name === "Village group" &&
      Number(first.total_amount) === 2700,
    "Booking source and agreed group rate persist",
  );
  const second = await booking(
    drillId,
    { rateUnit: "acre", areaAcres: 2, agreedRate: 850 },
    "Record second queue request",
  );
  await review(second.id);
  const earlyAllocation = await allocate(second.id, drillId, operatorId, "09:00", 2, 20);
  check(
    earlyAllocation.response.status === 409 &&
      String(earlyAllocation.data.error).includes("earlier queue request"),
    "Queue order blocks later booking jumping the line",
  );
  await testPool.query("DELETE FROM bookings WHERE id=$1", [second.id]);
  const firstApproval = await review(first.id);
  check(
    firstApproval.data.whatsappSent === false,
    "Booking approval survives unavailable WhatsApp credentials",
  );
  const assigned = await allocate(first.id, drillId, operatorId, "06:00", 3, 20);
  check(assigned.response.status === 200, "Allocate machine and operator with travel buffer");
  const conflictBooking = await booking(
    drillId,
    { rateUnit: "acre", areaAcres: 2, agreedRate: 850 },
    "Record overlapping request",
  );
  await review(conflictBooking.id);
  const conflict = await allocate(conflictBooking.id, drillId, operatorId, "09:00", 2, 20);
  check(
    conflict.response.status === 409 && String(conflict.data.error).includes("Schedule conflict"),
    "No double booking across machine/operator travel buffer",
  );
  const declined = await booking(
    reaperId,
    { rateUnit: "acre", areaAcres: 1 },
    "Record request for rejection workflow",
  );
  const declineResult = await review(declined.id, "reject");
  check(
    declineResult.data.whatsappSent === false,
    "Booking rejection survives unavailable WhatsApp credentials",
  );
  const declinedStatus = await testPool.query("SELECT status FROM bookings WHERE id=$1", [declined.id]);
  check(declinedStatus.rows[0].status === "cancelled", "Reject booking request and persist cancellation");
  const jobList = await expectApi("/api/jobs", { cookie: admin }, 200, "Assigned jobs visible to admin");
  const job = jobList.data.find((row) => Number(row.booking_id) === Number(first.id));
  check(Boolean(job), "Allocation creates a linked job");
  await expectApi(
    "/api/jobs",
    { method: "PATCH", cookie: admin, body: { jobId: job.id, action: "start", meter: 10 } },
    200,
    "Record job start meter",
  );
  await expectApi(
    "/api/fuel",
    {
      method: "POST",
      cookie: admin,
      body: {
        equipmentId: drillId,
        jobId: job.id,
        litres: 25,
        amount: 2500,
        meterHours: 12,
        note: "Two fills",
      },
    },
    201,
    "Record diesel against machine and job",
  );
  const image = new FormData();
  image.set("photo", new File([new Uint8Array([137, 80, 78, 71])], "field.png", { type: "image/png" }));
  const uploadResponse = await fetch(`${base}/api/jobs/photo`, {
    method: "POST",
    headers: { Cookie: admin },
    body: image,
  });
  const upload = await uploadResponse.json();
  check(
    uploadResponse.status === 201 && String(upload.url).startsWith("/uploads/jobs/"),
    "Upload field completion photo",
  );
  if (String(upload.url).startsWith("/uploads/jobs/"))
    temporaryUploads.push(path.join(process.cwd(), "public", upload.url.slice(1)));
  await expectApi(
    "/api/jobs",
    {
      method: "PATCH",
      cookie: admin,
      body: {
        jobId: job.id,
        action: "complete",
        endMeter: 13,
        areaAcres: 2.5,
        photoUrl: upload.url,
        notes: "Wet soil delay recorded",
      },
    },
    200,
    "Complete job with acreage and meter readings",
  );
  const farmerJob = await expectApi("/api/jobs", { cookie: farmer }, 200, "Farmer can see own completed job");
  const completedJob = farmerJob.data.find((row) => Number(row.id) === Number(job.id));
  check(
    completedJob?.status === "completed" && Number(completedJob.area_acres) === 2.5,
    "Completed acres and job status saved",
  );
  check(Number(completedJob.end_meter) === 13, "Job end meter saved");
  check(String(completedJob.photo_url).startsWith("/uploads/jobs/"), "Completion photo is linked to job");
  const noTaxNotice = await testPool.query(
    "SELECT message FROM notifications WHERE user_id=(SELECT user_id FROM farmers WHERE id=$1) AND title='Field job completed'",
    [farmerId],
  );
  check(
    noTaxNotice.rows[0]?.message.includes("GST not charged"),
    "Farm hire invoice is marked GST not charged",
  );
  await expectApi(
    "/api/jobs",
    { method: "PATCH", cookie: farmer, body: { jobId: job.id, action: "confirm" } },
    200,
    "Farmer confirms completed work",
  );
  const invoice = await expectApi(
    "/api/payments",
    { cookie: farmer },
    200,
    "Completed job appears in farmer invoices",
  );
  const bill = invoice.data.find((row) => Number(row.id) === Number(first.id));
  check(
    Number(bill?.total_amount) === 2250 && Boolean(bill?.invoice_no),
    "Invoice uses actual recorded acres and rate",
  );

  const pending = await booking(
    drillId,
    { rateUnit: "acre", areaAcres: 1 },
    "Create pending request for payment guard",
  );
  const pendingPay = await api("/api/payments", {
    method: "POST",
    cookie: admin,
    body: { bookingId: pending.id, amount: 1, method: "cash" },
  });
  check(pendingPay.response.status === 400, "Payment blocked before job completion and invoice");
  await expectApi(
    "/api/payments",
    { method: "POST", cookie: admin, body: { bookingId: first.id, amount: 1000, method: "cash" } },
    200,
    "Record partial cash payment",
  );
  const overpay = await api("/api/payments", {
    method: "POST",
    cookie: admin,
    body: { bookingId: first.id, amount: 1251, method: "upi" },
  });
  check(overpay.response.status === 400, "Overpayment is rejected");
  await expectApi(
    "/api/payments",
    { method: "POST", cookie: admin, body: { bookingId: first.id, amount: 1250, method: "upi" } },
    200,
    "Collect remaining UPI payment",
  );
  const paid = await testPool.query("SELECT COALESCE(SUM(amount),0) paid FROM payments WHERE booking_id=$1", [
    first.id,
  ]);
  check(Number(paid.rows[0].paid) === 2250, "Cash and UPI payment history reconciles to bill");

  const toolBooking = await booking(
    sprayerId,
    { startDate: yesterday, endDate: yesterday, rateUnit: "day", depositAmount: 1000 },
    "Check out small tool with deposit",
  );
  await review(toolBooking.id);
  const toolAllocated = await api("/api/bookings", {
    method: "PATCH",
    cookie: admin,
    body: {
      bookingId: toolBooking.id,
      equipmentId: sprayerId,
      startDate: yesterday,
      endDate: yesterday,
      startTime: "06:00",
      travelMinutes: 0,
    },
  });
  check(toolAllocated.response.status === 200, "Tool allocated without field operator");
  const allJobs = await (await api("/api/jobs", { cookie: admin })).data;
  const toolJob = allJobs.find((row) => Number(row.booking_id) === Number(toolBooking.id));
  await expectApi(
    "/api/jobs",
    { method: "PATCH", cookie: admin, body: { jobId: toolJob.id, action: "start", meter: 0 } },
    200,
    "Tool checkout begins",
  );
  await expectApi(
    "/api/jobs",
    {
      method: "PATCH",
      cookie: admin,
      body: {
        jobId: toolJob.id,
        action: "return-tool",
        returnedAt: `${date(0)}T15:00:00Z`,
        condition: "Cracked tank",
        damageFee: 100,
        lateRate: 100,
      },
    },
    200,
    "Record late/damaged tool return and deposit settlement",
  );
  const toolRow = await testPool.query(
    "SELECT status,total_amount,late_days,late_fee,damage_fee,deposit_refund,return_condition FROM bookings WHERE id=$1",
    [toolBooking.id],
  );
  check(
    toolRow.rows[0].status === "completed" &&
      Number(toolRow.rows[0].late_days) > 0 &&
      toolRow.rows[0].return_condition === "Cracked tank",
    "Tool return condition and late days persisted",
  );
  check(
    Number(toolRow.rows[0].damage_fee) === 100 &&
      Number(toolRow.rows[0].deposit_refund) === 900 &&
      Number(toolRow.rows[0].late_fee) > 0,
    "Damage deduction, late fee and remaining deposit refund calculated",
  );

  const harvest = await booking(
    combineId,
    { rateUnit: "acre", areaAcres: 2, agreedRate: 2000 },
    "Book combine harvest",
  );
  await review(harvest.id);
  const harvestAllocation = await allocate(harvest.id, combineId, operatorId, "07:00", 2, 0);
  check(harvestAllocation.response.status === 200, "Allocate combine and operator");
  const jobsAfterHarvestAllocation = await (await api("/api/jobs", { cookie: admin })).data;
  const harvestJob = jobsAfterHarvestAllocation.find((row) => Number(row.booking_id) === Number(harvest.id));
  await expectApi(
    "/api/jobs",
    { method: "PATCH", cookie: admin, body: { jobId: harvestJob.id, action: "start", meter: 20 } },
    200,
    "Start combine job",
  );
  await expectApi(
    "/api/jobs",
    {
      method: "PATCH",
      cookie: admin,
      body: {
        jobId: harvestJob.id,
        action: "complete",
        endMeter: 22,
        areaAcres: 2,
        notes: "Harvest complete",
      },
    },
    200,
    "Complete combine harvest",
  );
  const followup = await testPool.query("SELECT follow_up_booking_id FROM jobs WHERE id=$1", [harvestJob.id]);
  const reaper = await testPool.query("SELECT equipment_id,status,quantity FROM bookings WHERE id=$1", [
    followup.rows[0].follow_up_booking_id,
  ]);
  check(
    Number(reaper.rows[0].equipment_id) === reaperId &&
      reaper.rows[0].status === "pending" &&
      Number(reaper.rows[0].quantity) === 2,
    "Combine completion creates linked straw reaper request",
  );

  const stock = await expectApi(
    "/api/inventory",
    {
      method: "POST",
      cookie: admin,
      body: { action: "add", name: "PDF Test Belt", machineCategory: "Tractor", quantity: 2, unitCost: 500 },
    },
    200,
    "Receive spare part stock",
  );
  const part = await testPool.query("SELECT id,quantity FROM spare_parts WHERE name=$1", ["PDF Test Belt"]);
  await expectApi(
    "/api/inventory",
    { method: "POST", cookie: admin, body: { action: "use", partId: part.rows[0].id, quantity: 1 } },
    200,
    "Issue spare part from stock",
  );
  const emptyStock = await api("/api/inventory", {
    method: "POST",
    cookie: admin,
    body: { action: "use", partId: part.rows[0].id, quantity: 2 },
  });
  check(emptyStock.response.status === 400, "Spare stock cannot be used below zero");

  await testPool.query(
    "UPDATE equipment SET engine_hours=250,service_due_hours=250,service_interval_hours=250 WHERE id=$1",
    [serviceId],
  );
  const maintenance = await expectApi(
    "/api/maintenance",
    {
      method: "POST",
      cookie: admin,
      body: {
        equipmentId: serviceId,
        summary: "PDF service interval test",
        scheduledDate: tomorrow,
        cost: 500,
        engineHoursDue: 250,
        mechanic: "Test mechanic",
        partId: part.rows[0].id,
      },
    },
    201,
    "Schedule hour-based maintenance",
  );
  await expectApi(
    "/api/maintenance",
    {
      method: "PATCH",
      cookie: admin,
      body: {
        id: maintenance.data.id,
        action: "complete",
        cost: 500,
        partId: part.rows[0].id,
        partQuantity: 1,
      },
    },
    200,
    "Complete maintenance and consume part",
  );
  const serviced = await testPool.query("SELECT status,service_due_hours FROM equipment WHERE id=$1", [
    serviceId,
  ]);
  check(
    serviced.rows[0].status === "available" && Number(serviced.rows[0].service_due_hours) === 500,
    "Service completion advances next engine-hour due point",
  );

  const future = await booking(
    serviceId,
    { startDate: dayAfter, endDate: dayAfter, rateUnit: "hour", hours: 2 },
    "Create booking awaiting breakdown response",
  );
  await review(future.id);
  const futureAllocation = await allocate(future.id, serviceId, operatorId, "06:00", 2, 0);
  check(futureAllocation.response.status === 200, "Future booking allocated before breakdown");
  const breakdown = await expectApi(
    "/api/maintenance",
    {
      method: "POST",
      cookie: admin,
      body: {
        equipmentId: serviceId,
        summary: "Belt snapped",
        scheduledDate: date(0),
        breakdown: true,
        mechanic: "7000000003",
      },
    },
    201,
    "Record machine breakdown and block fleet item",
  );
  const broken = await testPool.query("SELECT status FROM equipment WHERE id=$1", [serviceId]);
  const rescheduled = await testPool.query("SELECT status,operator_id FROM bookings WHERE id=$1", [
    future.id,
  ]);
  const breakdownNotice = await testPool.query(
    "SELECT count(*)::int n FROM notifications WHERE farmer_id=$1 AND kind='maintenance'",
    [farmerId],
  );
  check(
    broken.rows[0].status === "maintenance" &&
      rescheduled.rows[0].status === "pending" &&
      rescheduled.rows[0].operator_id === null,
    "Breakdown releases future allocation for rescheduling",
  );
  check(breakdownNotice.rows[0].n > 0, "Waiting farmer receives breakdown notification");
  await expectApi(
    "/api/maintenance",
    { method: "PATCH", cookie: admin, body: { id: breakdown.data.id, action: "complete", cost: 700 } },
    200,
    "Close breakdown repair",
  );

  await expectApi(
    "/api/finance",
    {
      method: "POST",
      cookie: admin,
      body: {
        action: "expense",
        equipmentId: combineId,
        category: "Loan EMI",
        amount: 5000,
        note: "PDF test EMI",
      },
    },
    201,
    "Record running cost or loan EMI",
  );
  await expectApi(
    "/api/finance",
    {
      method: "POST",
      cookie: admin,
      body: {
        action: "subsidy",
        equipmentId: combineId,
        title: "Harvester subsidy",
        purchaseAmount: 1000000,
        percent: 40,
      },
    },
    201,
    "Create 40 percent subsidy claim",
  );
  const claim = await testPool.query("SELECT id,claim_amount FROM subsidy_claims WHERE title=$1", [
    "Harvester subsidy",
  ]);
  check(Number(claim.rows[0].claim_amount) === 400000, "Subsidy claim amount is forty percent");
  await expectApi(
    "/api/finance",
    {
      method: "POST",
      cookie: admin,
      body: { action: "subsidy-status", id: claim.rows[0].id, status: "submitted" },
    },
    201,
    "Track subsidy submission",
  );
  const workerData = await expectApi(
    "/api/finance",
    { cookie: admin },
    200,
    "Load operator ledger and finance records",
  );
  const earned = Number(workerData.data.workers.find((row) => Number(row.worker_id) === operatorId)?.earned);
  check(earned > 0, "Completed jobs accrue operator pay");
  await expectApi(
    "/api/finance",
    {
      method: "POST",
      cookie: admin,
      body: {
        action: "operator-payment",
        workerId: operatorId,
        amount: Math.min(earned, 1),
        note: "PDF test payout",
      },
    },
    201,
    "Pay operator against earned job pay",
  );
  const excessivePay = await api("/api/finance", {
    method: "POST",
    cookie: admin,
    body: { action: "operator-payment", workerId: operatorId, amount: 999999, note: "Invalid overpayment" },
  });
  check(excessivePay.response.status === 400, "Operator pay cannot exceed earned amount");

  await testPool.query("UPDATE bookings SET start_date=$2,end_date=$2,reminder_sent_at=NULL WHERE id=$1", [
    harvest.id,
    yesterday,
  ]);
  const reminders = await expectApi(
    "/api/reminders",
    { method: "POST", cookie: admin },
    200,
    "Generate overdue farmer reminder",
  );
  check(reminders.data.reminders > 0, "Overdue bill generates farmer notification");
  const reports = await expectApi(
    "/api/reports?period=week",
    { cookie: admin },
    200,
    "Load weekly analytics",
  );
  check(
    Number(reports.data.summary.farmers) === 1 && reports.data.machines.length >= 5,
    "Dashboard analytics include farmer and machine records",
  );
  check(
    reports.data.villages.some((row) => row.village === "Test Village"),
    "Village dues analytics include test village",
  );
  const csv = await api("/api/reports/export", { cookie: admin });
  check(
    csv.response.status === 200 && String(csv.data).includes("utilization_percent"),
    "Export machine and village report CSV",
  );
  const adminPage = await api("/dashboard/admin", { cookie: admin });
  check(
    adminPage.response.status === 200 && String(adminPage.data).includes("Dispatch &amp; jobs"),
    "Admin page exposes operational modules",
  );
  const operationPage = await api("/operations?tab=finance", { cookie: admin });
  check(
    operationPage.response.status === 200 && String(operationPage.data).includes("Dispatch and close jobs"),
    "Operations workbench route renders",
  );

  console.log(`\n${passed} PDF workflow checks passed in isolated schema ${schema}.`);
}

try {
  await run();
} finally {
  if (server && server.exitCode === null) server.kill("SIGTERM");
  await Promise.all(temporaryUploads.map((file) => rm(file, { force: true })));
  await writeFile(tsconfigPath, originalTsconfig);
  await writeFile(nextEnvPath, originalNextEnv);
  await rm(testDistDir, { recursive: true, force: true });
  await testPool.end();
  await rootPool.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`).catch(() => {});
  await rootPool.end();
}
