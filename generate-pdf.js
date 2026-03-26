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

  // Generate etiquette energie based on classeEnergie
  const classeEnergie = data.performance.classeEnergie;
  const consommation = data.performance.consommationEnergiePrimaire;
  const emissions = data.performance.emissionsCO2;

  const etiquettePositions = {
    A: { consommation: 22.4, energiePrimaire: 23.0723, emissions: 23.0, etoile: 24.6074, valeurs: 24.3199, unites: 26.2739 },
    B: { consommation: 24.4, energiePrimaire: 25.0723, emissions: 25.0, etoile: 26.7074, valeurs: 26.5199, unites: 28.5739 },
    C: { consommation: 26.4, energiePrimaire: 27.0723, emissions: 27.0, etoile: 28.7074, valeurs: 28.5199, unites: 30.59 },
    D: { consommation: 28.9922, energiePrimaire: 29.6922, emissions: 29.667, etoile: 31.4074, valeurs: 31.0199, unites: 32.9739 },
    E: { consommation: 31.0, energiePrimaire: 31.7, emissions: 31.5, etoile: 33.3, valeurs: 33.0, unites: 34.9 },
    F: { consommation: 33.2, energiePrimaire: 33.9723, emissions: 33.8, etoile: 35.7074, valeurs: 35.4199, unites: 37.39 },
    G: { consommation: 35.2, energiePrimaire: 35.9723, emissions: 35.8, etoile: 37.7074, valeurs: 37.5199, unites: 39.539 },
  };

  const pos = etiquettePositions[classeEnergie] || etiquettePositions["D"];

  const etiquetteHtml = `
          <div style="position: absolute; left: 4.88em; top: 22em; width: 27.75em; z-index: 10;">
            <img
              src="assets/SVG/DPE__etiquette energie ${classeEnergie}.svg"
              alt="Étiquette énergie ${classeEnergie}"
              style="width: 100%; height: auto;"
            />
          </div>
          <div class="pdf24_01" style="left: 6.309em; top: ${pos.consommation}em">
            <span class="pdf24_44 pdf24_45 pdf24_41">consommation &nbsp;</span>
          </div>
          <div class="pdf24_01" style="left: 6.0345em; top: ${pos.energiePrimaire}em">
            <span
              class="pdf24_46 pdf24_45 pdf24_38"
              style="word-spacing: 0.0029em"
              >(énergie primaire) &nbsp;</span
            >
          </div>
          <div class="pdf24_01" style="left: 11.0322em; top: ${pos.emissions}em">
            <span class="pdf24_44 pdf24_45 pdf24_47">émissions &nbsp;</span>
          </div>
          <div class="pdf24_01" style="left: 13.1092em; top: ${pos.etoile}em">
            <span class="pdf24_48 pdf24_14 pdf24_12">*</span>
          </div>
          <div class="pdf24_01" style="left: 6.9287em; top: ${pos.valeurs}em">
            <span
              class="pdf24_49 pdf24_14 pdf24_12"
              style="word-spacing: 0.8264em"
              >${consommation} ${emissions} &nbsp;</span
            >
          </div>
          <div class="pdf24_01" style="left: 6.9055em; top: ${pos.unites}em">
            <span class="pdf24_44 pdf24_45 pdf24_17">kWh/m</span
            ><sup style="top: -0.1942em"
              ><span class="pdf24_50 pdf24_45 pdf24_12">2</span></sup
            ><span class="pdf24_44 pdf24_45 pdf24_51">/an &nbsp;</span>
          </div>
          <div class="pdf24_01" style="left: 10.7522em; top: ${pos.unites}em">
            <span
              class="pdf24_44 pdf24_45 pdf24_52"
              style="word-spacing: 0.0193em"
              >kg CO₂/m²/an &nbsp;</span
            >
          </div>`;

  html = html.replace("<!-- ETIQUETTE_ENERGIE -->", etiquetteHtml);

  // Generate etiquette GES based on classeGES
  const classeGES = data.performance.classeGES;

  const gesPositions = {
    A: { top: 28.2905, left: 39.8325 },
    B: { top: 29.2905, left: 39.8325 },
    C: { top: 30.3905, left: 39.8325 },
    D: { top: 31.3905, left: 39.8325 },
    E: { top: 32.3905, left: 40.2325 },
    F: { top: 33.3905, left: 40.3325 },
    G: { top: 34.4505, left: 40.3325 },
  };

  const gesPos = gesPositions[classeGES] || gesPositions["D"];

  const gesHtml = `
          <div class="pdf24_01" style="left: ${gesPos.left}em; top: ${gesPos.top}em">
            <span class="pdf24_53 pdf24_14 pdf24_54">${emissions}</span
            ><span
              class="pdf24_55 pdf24_45 pdf24_52"
              style="word-spacing: 0.0193em"
              >kg CO₂/m²/an &nbsp;</span
            >
          </div>
          <div style="position: absolute; left: 30.7em; top: 22.2em; width: 16em; z-index: 10;">
            <img
              src="assets/SVG/DPE__etiquette GES ${classeGES}.svg"
              alt="Étiquette énergie GES ${classeGES}"
              style="width: 100%; height: auto;"
            />
          </div>`;

  html = html.replace("<!-- ETIQUETTE_GES -->", gesHtml);

  const isolation = data.isolation.global;

  const isolationPos = `
          <div style="position: absolute; left: 25.4em; top: 7.8em; width: 21.3em;">
            <img
              src="assets/SVG/DPE__PICTO P2 note isolation ${isolation}.svg"
              alt=""
              style="width: 100%; height: auto;"
            />`;
  
html = html.replace("<!-- Performance_de_l'isolation -->", isolationPos);
          

  // Write processed HTML to a temp file so relative paths (CSS, images) resolve
  fs.writeFileSync(tempHtmlPath, html, "utf-8");

  const browser = await puppeteer.launch();
  const page = await browser.newPage();

  await page.setViewport({ width: 794, height: 1123, deviceScaleFactor: 1 });
  await page.emulateMediaType("print");

  const fileUrl = `file:///${tempHtmlPath.replace(/\\/g, "/")}`;
  await page.goto(fileUrl, {
    waitUntil: "networkidle0",
    timeout: 60000,
  });

  await page.addStyleTag({
    content: `
      html, body { margin: 0 !important; padding: 0 !important; }
      .pdf24_02 { margin: 0 !important; padding: 0 !important; }
      .pdf24_03 { height: 0 !important; overflow: visible !important; margin: 0 !important; padding: 0 !important; }
      .pdf24_view { font-size: 1em !important; transform: none !important; margin: 0 !important; padding: 0 !important; }
    `,
  });

  await page.pdf({
    path: outputPath,
    preferCSSPageSize: true,
    printBackground: true,
    margin: { top: "0", right: "0", bottom: "0", left: "0" },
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
