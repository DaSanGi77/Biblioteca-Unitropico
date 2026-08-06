"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const storageSource = fs.readFileSync(
  path.join(__dirname, "..", "js", "library-storage.js"),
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

function createStorage(initialValues) {
  const localStorage = createLocalStorage(initialValues);
  const window = {};
  const context = vm.createContext({ localStorage, window });
  vm.runInContext(storageSource, context);
  return { localStorage, storage: window.LibraryStorage };
}

test("reads and writes JSON values", function () {
  const { storage } = createStorage();
  const reservations = [{ id: 4 }];

  assert.equal(storage.writeJson(storage.keys.reservations, reservations), true);
  assert.equal(
    JSON.stringify(storage.readJson(storage.keys.reservations, [])),
    JSON.stringify(reservations),
  );

  const circularValue = {};
  circularValue.self = circularValue;
  assert.equal(storage.writeJson("circular", circularValue), false);
  assert.equal(storage.writeJson(storage.keys.circulation, [{ id: "mov-1", bookId: 4 }]), true);
});

test("exports only data managed by the library", function () {
  const { storage } = createStorage({
    utrp_favorites_v1: "[4]",
    "bu_resume_pdfs/book.pdf": "8",
    unrelated_key: "keep me private",
  });

  const backup = storage.exportData();

  assert.equal(backup.items.utrp_favorites_v1, "[4]");
  assert.equal(backup.items["bu_resume_pdfs/book.pdf"], "8");
  assert.equal(Object.hasOwn(backup.items, "unrelated_key"), false);
});

test("rejects backup entries outside the managed namespace", function () {
  const { storage, localStorage } = createStorage();
  const imported = storage.importData({
    version: 1,
    items: { unrelated_key: "unexpected" },
  });

  assert.equal(imported, false);
  assert.equal(localStorage.getItem("unrelated_key"), null);
});

test("imports a valid backup", function () {
  const { storage, localStorage } = createStorage();
  const imported = storage.importData({
    version: 1,
    items: {
      utrp_theme_v1: "dark",
      "bu_resume_pdfs/book.pdf": "12",
    },
  });

  assert.equal(imported, true);
  assert.equal(localStorage.getItem("utrp_theme_v1"), "dark");
  assert.equal(localStorage.getItem("bu_resume_pdfs/book.pdf"), "12");
});

test("clears managed values without deleting unrelated site data", function () {
  const { storage, localStorage } = createStorage({
    utrp_theme_v1: "dark",
    "bu_resume_pdfs/book.pdf": "8",
    unrelated_key: "preserved",
  });

  storage.clear();

  assert.equal(localStorage.getItem("utrp_theme_v1"), null);
  assert.equal(localStorage.getItem("bu_resume_pdfs/book.pdf"), null);
  assert.equal(localStorage.getItem("unrelated_key"), "preserved");
});
