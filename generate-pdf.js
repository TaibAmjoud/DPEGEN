const fs = require("fs");
const path = require("path");
const puppeteer = require("puppeteer");

async function generatePDF() {
  const templatePath = path.join(__dirname, "dpe-template.html");
  const dataPath = path.join(__dirname, "dpe-data.json");
  const outputPath = path.join(__dirname, "dpe-output.pdf");
  const tempHtmlPath = path.join(__dirname, "dpe-temp.html");

  let html = fs.readFileSync(templatePath, "utf-8");
  const data = JSON.parse(fs.readFileSync(dataPath, "utf-8"));

  // Replace all {{section.key}} placeholders with values from data
  html = html.replace(/\{\{(\w+)\.(\w+)\}\}/g, (match, section, key) => {
    if (data[section] && data[section][key] !== undefined) {
      return data[section][key];
    }
    console.warn(`Warning: no value found for placeholder ${match}`);
    return match;
  });

  // Write processed HTML to a temp file so relative paths (CSS, images) resolve
  fs.writeFileSync(tempHtmlPath, html, "utf-8");

  const browser = await puppeteer.launch();
  const page = await browser.newPage();

  const fileUrl = `file:///${tempHtmlPath.replace(/\\/g, "/")}`;
  await page.goto(fileUrl, {
    waitUntil: "networkidle0",
    timeout: 60000,
  });

  await page.pdf({
    path: outputPath,
    format: "A4",
    printBackground: true,
    margin: { top: 0, right: 0, bottom: 0, left: 0 },
  });

  await browser.close();

  // Clean up temp file
  fs.unlinkSync(tempHtmlPath);

  console.log(`PDF generated: ${outputPath}`);
}

generatePDF().catch((err) => {
  console.error("Error generating PDF:", err);
  process.exit(1);
});
