"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const projectRoot = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(projectRoot, "index.html"), "utf8");
const styles = fs.readFileSync(path.join(projectRoot, "css", "styles.css"), "utf8");
const script = fs.readFileSync(path.join(projectRoot, "js", "script.js"), "utf8");

const officialSocialUrls = [
  "https://www.facebook.com/unitropico.edu.co/",
  "https://www.instagram.com/unitropicooficial/",
  "https://x.com/Unitropico",
  "https://www.youtube.com/channel/UCfUDc2juc_RXEXwWiCfN4IA",
  "https://www.linkedin.com/in/universidad-internacional-del-tr%C3%B3pico-americano-unitr%C3%B3pico-6702a9230/",
  "https://www.tiktok.com/@unitropicoinforma",
];

test("the footer links every official Unitropico social profile safely", function () {
  const socialBlock = html.match(
    /<div aria-label="Redes sociales oficiales de Unitropico" class="social-row">([\s\S]*?)<\/div>/i,
  );
  assert.ok(socialBlock, "Social links container is missing");

  officialSocialUrls.forEach(function (url) {
    const escapedUrl = url.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const anchorPattern = new RegExp(
      '<a[^>]+href="' + escapedUrl + '"[^>]+rel="noopener noreferrer"[^>]+target="_blank"',
      "i",
    );
    assert.match(html, anchorPattern, "Missing or unsafe social link: " + url);
  });
  assert.doesNotMatch(socialBlock[1], /<a[^>]+href="#"/i);
});

test("the search action keeps an explicit high-contrast text color", function () {
  assert.match(styles, /\.hero-search button\s*\{[\s\S]*?color:\s*(?:#fff(?:fff)?|white)\s*;/i);
  assert.match(html, /<button type="submit">Buscar<\/button>/);
});

test("dark mode gives every account control an explicit contrasting color pair", function () {
  assert.match(
    styles,
    /html\[data-theme="dark"\] \.account-btn\s*\{[\s\S]*?background:\s*rgba\(20,\s*57,\s*47,\s*0?\.98\)[\s\S]*?color:\s*#f7fbf8/i,
  );
  assert.match(
    styles,
    /html\[data-theme="dark"\] \.account-avatar\s*\{[\s\S]*?background:\s*#e5b653[\s\S]*?color:\s*#014843/i,
  );
  assert.match(
    styles,
    /html\[data-theme="dark"\] \.admin-access-btn\s*\{[\s\S]*?background:\s*#e5b653[\s\S]*?color:\s*#014843/i,
  );
  assert.match(
    styles,
    /html\[data-theme="dark"\] \.admin-access-btn \.reservas-badge\s*\{[\s\S]*?background:\s*#014843[\s\S]*?color:\s*#fff/i,
  );
});

test("the presentation explains the handoff between student and library staff", function () {
  assert.match(html, /id="workflowProof"/);
  assert.match(html, /Experiencia estudiante/);
  assert.match(html, /Operación bibliotecaria/);
  assert.match(html, /Trazabilidad de punta a punta/);
});

test("the layout has explicit contracts for small, large and ultrawide screens", function () {
  assert.match(html, /width=device-width, initial-scale=1\.0, viewport-fit=cover/);
  assert.match(styles, /--layout-max:\s*1180px/);
  assert.match(styles, /@media \(min-width:\s*1600px\)/);
  assert.match(styles, /@media \(min-width:\s*2200px\)/);
  assert.match(styles, /@media \(min-width:\s*901px\) and \(max-height:\s*820px\)/);
  assert.match(styles, /max-height:\s*calc\(100dvh - 76px\)/);
});

test("floating controls stay outside the document flow and hot paths are scheduled once", function () {
  assert.match(styles, /\.back-to-top\s*\{[\s\S]*?position:\s*fixed/);
  assert.match(styles, /\.back-to-top\.show\s*\{[\s\S]*?pointer-events:\s*auto/);
  assert.match(script, /var bookById = new Map\(\)/);
  assert.match(script, /var bookSearchTextById = new Map\(\)/);
  assert.equal((script.match(/addEventListener\("scroll"/g) || []).length, 1);
});
