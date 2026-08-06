"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const projectRoot = path.join(__dirname, "..");
const storageSource = fs.readFileSync(path.join(projectRoot, "js", "library-storage.js"), "utf8");
const circulationSource = fs.readFileSync(
  path.join(projectRoot, "js", "library-circulation.js"),
  "utf8",
);

function createLocalStorage(initialValues) {
  const values = new Map(Object.entries(initialValues || {}));
  return {
    get length() {
      return values.size;
    },
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      values.set(key, String(value));
    },
    removeItem(key) {
      values.delete(key);
    },
    key(index) {
      return Array.from(values.keys())[index] || null;
    },
  };
}

function createFixture(initialValues) {
  const localStorage = createLocalStorage(initialValues);
  const window = {};
  const context = vm.createContext({ localStorage, window });
  vm.runInContext(storageSource, context);
  vm.runInContext(circulationSource, context);
  const catalog = [{ id: 4, title: "Estructuras de Datos", totalCopies: 3, availableCopies: 2 }];
  const fixedNow = new Date("2026-08-03T14:00:00.000Z");
  const circulation = window.LibraryCirculationCore.create({
    storage: window.LibraryStorage,
    catalog,
    now: function () {
      return new Date(fixedNow);
    },
  });
  return { catalog, circulation, localStorage, storage: window.LibraryStorage };
}

test("a student request does not reduce inventory before approval", function () {
  const { catalog, circulation } = createFixture();
  const request = circulation.requestLoan(4);

  assert.equal(request.status, circulation.status.PENDING);
  assert.equal(catalog[0].availableCopies, 2);
});

test("the complete loan and return flow updates inventory at the verified steps", function () {
  const { catalog, circulation } = createFixture();
  const request = circulation.requestLoan(4);

  circulation.switchRole("admin");
  const approved = circulation.approve(request.id);
  assert.equal(approved.status, circulation.status.APPROVED);
  assert.equal(catalog[0].availableCopies, 1);

  const loan = circulation.registerCheckout(request.id);
  assert.equal(loan.status, circulation.status.LOANED);
  assert.equal(loan.dueAt, "2026-08-13T14:00:00.000Z");

  circulation.switchRole("student");
  const reportedReturn = circulation.requestReturn(request.id);
  assert.equal(reportedReturn.status, circulation.status.RETURN_REQUESTED);
  assert.equal(catalog[0].availableCopies, 1);

  circulation.switchRole("admin");
  const returned = circulation.confirmReturn(request.id);
  assert.equal(returned.status, circulation.status.RETURNED);
  assert.equal(catalog[0].availableCopies, 2);
});

test("role restrictions are enforced by the circulation model", function () {
  const { circulation } = createFixture();
  const request = circulation.requestLoan(4);

  assert.throws(function () {
    circulation.approve(request.id);
  }, /administrativo/);
  circulation.switchRole("admin");
  assert.throws(function () {
    circulation.requestLoan(4);
  }, /estudiante/);
});

test("legacy reservations migrate as pending requests without reserving inventory", function () {
  const legacy = JSON.stringify([{ id: 4, createdAt: "2026-07-30T10:00:00.000Z" }]);
  const { catalog, circulation, localStorage, storage } = createFixture({
    utrp_reservas_v2: legacy,
  });

  assert.equal(circulation.migrateLegacyReservations(), 1);
  assert.equal(circulation.list()[0].status, circulation.status.PENDING);
  assert.equal(catalog[0].availableCopies, 2);
  assert.equal(localStorage.getItem(storage.keys.reservations), null);
});
