"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const projectRoot = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(projectRoot, "index.html"), "utf8");
const styles = fs.readFileSync(path.join(projectRoot, "css", "styles.css"), "utf8");

const officialSocialUrls = [
  "https://www.facebook.com/unitropico.edu.co/",
  "https://www.instagram.com/unitropicooficial/",
  "https://x.com/Unitropico",
  "https://www.youtube.com/channel/UCfUDc2juc_RXEXwWiCfN4IA",
  "https://www.linkedin.com/in/universidad-internacional-del-tr%C3%B3pico-americano-unitr%C3%B3pico-6702a9230/",
  "https://www.tiktok.com/@unitropicoinforma"
];

test("the footer links every official Unitropico social profile safely", function () {
  const socialBlock = html.match(/<div aria-label="Redes sociales oficiales de Unitropico" class="social-row">([\s\S]*?)<\/div>/i);
  assert.ok(socialBlock, "Social links container is missing");

  officialSocialUrls.forEach(function (url) {
    const escapedUrl = url.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const anchorPattern = new RegExp(
      "<a[^>]+href=\"" + escapedUrl + "\"[^>]+rel=\"noopener noreferrer\"[^>]+target=\"_blank\"",
      "i"
    );
    assert.match(html, anchorPattern, "Missing or unsafe social link: " + url);
  });
  assert.doesNotMatch(socialBlock[1], /<a[^>]+href="#"/i);
});

test("the search action keeps an explicit high-contrast text color", function () {
  assert.match(styles, /\.hero-search button\{[\s\S]*?color:#FFFFFF;/);
  assert.match(html, /<button type="submit">Buscar<\/button>/);
});
