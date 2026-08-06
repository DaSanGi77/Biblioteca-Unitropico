"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const projectRoot = path.join(__dirname, "..");
const digitalCatalogSource = fs.readFileSync(
  path.join(projectRoot, "js", "digital-books.js"),
  "utf8",
);
const catalogSource = fs.readFileSync(path.join(projectRoot, "js", "books.js"), "utf8");
const context = vm.createContext({ window: {} });
vm.runInContext(digitalCatalogSource, context);
vm.runInContext(
  catalogSource +
    "; globalThis.catalogData = {categories: categories, books: books, metrics: getCatalogMetrics(books)};",
  context,
);

const categories = Array.from(context.catalogData.categories);
const books = Array.from(context.catalogData.books);
const programs = categories.flatMap(function (category) {
  return Array.from(category.programs).map(function (program) {
    return { categoryId: category.id, program };
  });
});

test("catalog identifiers are unique", function () {
  const bookIds = books.map(function (book) {
    return book.id;
  });
  const categoryIds = categories.map(function (category) {
    return category.id;
  });
  const programIds = programs.map(function (item) {
    return item.program.id;
  });

  assert.equal(new Set(bookIds).size, bookIds.length);
  assert.equal(new Set(categoryIds).size, categoryIds.length);
  assert.equal(new Set(programIds).size, programIds.length);
});

test("category icons use the shared vector icon system", function () {
  const iconNames = categories.map(function (category) {
    return category.icon;
  });
  assert.deepEqual(iconNames.sort(), ["business", "engineering", "health", "humanities"]);
});

test("the expanded catalog has at least sixty titles and covers every collection", function () {
  assert.ok(books.length >= 60);
  categories.forEach(function (category) {
    const categoryBooks = books.filter(function (book) {
      return book.category === category.id;
    });
    assert.ok(categoryBooks.length >= 10, "Collection is still too small: " + category.id);
  });
});

test("every book belongs to a valid category, program and area", function () {
  books.forEach(function (book) {
    const category = categories.find(function (item) {
      return item.id === book.category;
    });
    const program = programs.find(function (item) {
      return item.program.id === book.program;
    });

    assert.ok(category, "Unknown category for book " + book.id);
    assert.ok(program, "Unknown program for book " + book.id);
    assert.equal(program.categoryId, category.id, "Program/category mismatch for book " + book.id);
    assert.ok(
      Array.from(program.program.areas).includes(book.area),
      "Unknown area for book " + book.id,
    );
  });
});

test("copy availability stays within valid bounds", function () {
  books.forEach(function (book) {
    assert.ok(Number.isInteger(book.totalCopies) && book.totalCopies >= 0);
    assert.ok(Number.isInteger(book.availableCopies) && book.availableCopies >= 0);
    assert.ok(book.availableCopies <= book.totalCopies, "Invalid copy count for book " + book.id);
  });
});

test("every digital book points to an existing local file", function () {
  const digitalBooks = books.filter(function (book) {
    return book.digitalUrl;
  });
  assert.ok(digitalBooks.length > 0);
  digitalBooks.forEach(function (book) {
    assert.equal(fs.existsSync(path.join(projectRoot, book.digitalUrl)), true, book.digitalUrl);
  });
});

test("catalog metrics are derived from the loaded records", function () {
  const metrics = context.catalogData.metrics;
  assert.equal(metrics.titles, books.length);
  assert.equal(
    metrics.physicalCopies,
    books.reduce(function (sum, book) {
      return sum + book.totalCopies;
    }, 0),
  );
  assert.equal(
    metrics.availableCopies,
    books.reduce(function (sum, book) {
      return sum + book.availableCopies;
    }, 0),
  );
  assert.equal(
    metrics.digitalBooks,
    books.filter(function (book) {
      return book.digitalUrl;
    }).length,
  );
});
