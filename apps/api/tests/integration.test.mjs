import test from "node:test";
import assert from "node:assert/strict";

const BASE = "http://localhost:4000/api/v1";
const PASSWORD = "ClientSphere_Test@12345";
const suffix = `${Date.now()}${Math.floor(Math.random() * 10000)}`;

async function request(path, method = "GET", token = null, body = undefined) {
  const headers = {};

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const text = await response.text();
  let data = {};

  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }

  return { status: response.status, data };
}

function getRecord(data, key) {
  return data?.[key] ?? data?.data?.[key] ?? data?.data ?? data;
}

function getList(data, key) {
  const value = data?.[key] ?? data?.data?.[key] ?? data?.data ?? data;
  return Array.isArray(value) ? value : [];
}

test("ClientSphere API integration and ownership tests", async () => {
  let tokenA;
  let tokenB;
  let contactAId;
  let dealAId;
  let taskAId;

  const emailA = `cs-test-a-${suffix}@example.com`;
  const emailB = `cs-test-b-${suffix}@example.com`;

  try {
    console.log("\n1. Register User A");
    const registerA = await request("/auth/register", "POST", null, {
      name: "ClientSphere Test A",
      email: emailA,
      password: PASSWORD,
    });

    assert.equal(registerA.status, 201, JSON.stringify(registerA.data));
    tokenA = registerA.data.token;
    assert.ok(tokenA, "Registration should return a token");

    console.log("2. Register User B");
    const registerB = await request("/auth/register", "POST", null, {
      name: "ClientSphere Test B",
      email: emailB,
      password: PASSWORD,
    });

    assert.equal(registerB.status, 201, JSON.stringify(registerB.data));
    tokenB = registerB.data.token;
    assert.ok(tokenB, "Registration should return a token");

    console.log("3. Login verification");
    const login = await request("/auth/login", "POST", null, {
      email: emailA,
      password: PASSWORD,
    });

    assert.equal(login.status, 200, JSON.stringify(login.data));
    assert.ok(login.data.token);

    console.log("4. Current user verification");
    const me = await request("/auth/me", "GET", tokenA);
    assert.equal(me.status, 200, JSON.stringify(me.data));

    console.log("5. Missing and invalid token checks");
    assert.equal((await request("/contacts")).status, 401);
    assert.equal((await request("/contacts", "GET", "invalid-token")).status, 401);

    console.log("6. SALES_REP company write restriction");
    const companyWrite = await request("/companies", "POST", tokenA, {
      name: `Restricted Test Company ${suffix}`,
    });

    assert.equal(companyWrite.status, 403, JSON.stringify(companyWrite.data));

    console.log("7. Company read access");
    const companyRead = await request("/companies", "GET", tokenA);
    assert.equal(companyRead.status, 200, JSON.stringify(companyRead.data));

    console.log("8. Create User A contact");
    const contactCreate = await request("/contacts", "POST", tokenA, {
      firstName: "Test",
      lastName: "Contact",
      email: `contact-${suffix}@example.com`,
    });

    assert.equal(contactCreate.status, 201, JSON.stringify(contactCreate.data));
    const contact = getRecord(contactCreate.data, "contact");
    contactAId = contact.id;
    assert.ok(contactAId, "Contact creation should return an ID");

    console.log("9. Verify contact ownership isolation");
    const contactsB = await request("/contacts", "GET", tokenB);
    assert.equal(contactsB.status, 200);
    const listB = getList(contactsB.data, "contacts");
    assert.ok(!listB.some((item) => item.id === contactAId));

    const unauthorizedContactUpdate = await request(
      `/contacts/${contactAId}`,
      "PATCH",
      tokenB,
      { firstName: "Unauthorized" }
    );
    assert.equal(unauthorizedContactUpdate.status, 404);

    const unauthorizedContactDelete = await request(
      `/contacts/${contactAId}`,
      "DELETE",
      tokenB
    );
    assert.equal(unauthorizedContactDelete.status, 404);

    console.log("10. Update and delete own contact");
    const contactUpdate = await request(
      `/contacts/${contactAId}`,
      "PATCH",
      tokenA,
      { firstName: "Updated" }
    );
    assert.equal(contactUpdate.status, 200, JSON.stringify(contactUpdate.data));

    console.log("11. Create, update and delete deal");
    const dealCreate = await request("/deals", "POST", tokenA, {
      title: `Integration Test Deal ${suffix}`,
      value: 1250,
      stage: "LEAD",
      probability: 20,
    });

    assert.equal(dealCreate.status, 201, JSON.stringify(dealCreate.data));
    dealAId = getRecord(dealCreate.data, "deal").id;
    assert.ok(dealAId);

    const dealsB = await request("/deals", "GET", tokenB);
    assert.equal(dealsB.status, 200);
    assert.ok(!getList(dealsB.data, "deals").some((item) => item.id === dealAId));

    const dealUpdate = await request(
      `/deals/${dealAId}`,
      "PATCH",
      tokenA,
      { stage: "QUALIFIED" }
    );
    assert.equal(dealUpdate.status, 200, JSON.stringify(dealUpdate.data));

    console.log("12. Create, update and delete task");
    const taskCreate = await request("/tasks", "POST", tokenA, {
      title: `Integration Test Task ${suffix}`,
      description: "Automated integration test",
    });

    assert.equal(taskCreate.status, 201, JSON.stringify(taskCreate.data));
    taskAId = getRecord(taskCreate.data, "task").id;
    assert.ok(taskAId);

    const tasksB = await request("/tasks", "GET", tokenB);
    assert.equal(tasksB.status, 200);
    assert.ok(!getList(tasksB.data, "tasks").some((item) => item.id === taskAId));

    const taskUpdate = await request(
      `/tasks/${taskAId}`,
      "PATCH",
      tokenA,
      { status: "IN_PROGRESS" }
    );
    assert.equal(taskUpdate.status, 200, JSON.stringify(taskUpdate.data));

    console.log("\nAll integration checks passed.");
  } finally {
    console.log("\nCleaning up test records...");

    if (tokenA && contactAId) {
      await request(`/contacts/${contactAId}`, "DELETE", tokenA);
    }

    if (tokenA && dealAId) {
      await request(`/deals/${dealAId}`, "DELETE", tokenA);
    }

    if (tokenA && taskAId) {
      await request(`/tasks/${taskAId}`, "DELETE", tokenA);
    }

    console.log("Test record cleanup finished.");
    console.log("Temporary test accounts are retained; no existing accounts were changed.");
  }
});
