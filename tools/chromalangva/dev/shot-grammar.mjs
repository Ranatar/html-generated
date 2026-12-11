// Снимок режима «Грамматика» целиком: node dev/shot-grammar.mjs [письмо]
import { chromium } from 'playwright-core';
import path from 'node:path';
const theme = process.argv[2] || 'night';
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await b.newPage({ viewport: { width: 1400, height: +(process.env.H || 900) } });
await p.goto('file://' + path.resolve('../chromalangva.html'));
await p.evaluate((t) => localStorage.setItem('chromalangva.theme', t), theme);
await p.reload(); await p.click('.tabs button[data-mode="grammar"]'); await p.waitForTimeout(500);
await p.locator('#grammar .doc-page').screenshot({ path: `/tmp/grammar-${theme}.png` });
await b.close();
