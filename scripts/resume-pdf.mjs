// Builds public/Shamit-Patel-Resume.pdf from resume.html with real, selectable text
// (so recruiters' ATS software and Ctrl+F can read it).
//
// Run after editing the resume:   npm run resume:pdf
// First time only:                npx playwright install chromium
import { preview } from 'vite';
import { chromium } from 'playwright';

const OUT = 'public/Shamit-Patel-Resume.pdf';

const server = await preview({ preview: { port: 4179, strictPort: true }, logLevel: 'silent' });
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto('http://localhost:4179/resume.html', { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.emulateMedia({ media: 'print' });
  await page.pdf({ path: OUT, format: 'A4', printBackground: true, preferCSSPageSize: true, tagged: true });
  console.log(`Saved ${OUT}`);
} finally {
  await browser.close();
  await server.close();
}
