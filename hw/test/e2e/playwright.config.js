// รันกับเว็บโหมดจำลองที่เปิดอยู่ที่ :3430 (cd hw/app && docker compose up -d --build) — ทดสอบทีละตัวเพราะแชร์ฐานข้อมูลเดียว
const { defineConfig } = require('@playwright/test');
module.exports = defineConfig({
  testDir: '.', testMatch: '*.spec.js', workers: 1, retries: 0, timeout: 120000, fullyParallel: false,
  reporter: [['list'], ['json', { outputFile: 'results.json' }]],
  use: { baseURL: process.env.BASE_URL || 'http://127.0.0.1:3430', video: 'on', viewport: { width: 1100, height: 680 } },
});
