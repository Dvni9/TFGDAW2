const PDFDocument = require('pdfkit');

const STATUS_COLORS = { PURPLE: '#7E22CE', GREEN: '#15803D', YELLOW: '#A16207' };
const COMPOUND_LETTER = { SOFT: 'S', MEDIUM: 'M', HARD: 'H', INTERMEDIATE: 'I', WET: 'W', UNKNOWN: '?' };

function formatLap(seconds) {
  if (!seconds) return '--:--.---';
  const minutes = Math.floor(seconds / 60);
  const rest = (seconds % 60).toFixed(3).padStart(6, '0');
  return `${minutes}:${rest}`;
}

function fixed(value, digits = 3) {
  return value === null || value === undefined ? '' : Number(value).toFixed(digits);
}

function signed(value, digits = 3) {
  if (value === null || value === undefined) return '';
  return `${value > 0 ? '+' : ''}${Number(value).toFixed(digits)}`;
}

function driverLabel(driver) {
  const info = driver.info;
  return info ? `${info.nameAcronym} #${driver.number}` : `#${driver.number}`;
}

function sessionTitle(session) {
  if (!session) return 'Sesion sin identificar';
  return `${session.year} ${session.countryName} - ${session.sessionName} (${session.circuitShortName})`;
}

// Excel en configuracion regional espanola espera ';' como separador y ',' como decimal.
function csvCell(value) {
  if (value === null || value === undefined) return '';
  const raw = String(value);
  const text = /^[+-]?\d+\.\d+$/.test(raw) ? raw.replace('.', ',') : raw;
  return /[;"\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function csvRow(cells) {
  return cells.map(csvCell).join(';');
}

function generateComparisonCsv(data) {
  const { driver1, driver2, sectors, speedTrap, weather, comparisonLaps, session } = data;
  const lines = [];

  lines.push(csvRow(['PitWall', 'Comparativa de telemetria']));
  lines.push(csvRow(['Sesion', sessionTitle(session)]));
  lines.push(csvRow(['Inicio de sesion (UTC)', session ? session.dateStart : '']));
  lines.push('');

  lines.push(csvRow(['Resumen', 'Piloto', 'Escuderia', 'Vuelta rapida', 'Ritmo medio limpio (s)', 'Vueltas', 'Velocidad punta (km/h)']));
  for (const d of [driver1, driver2]) {
    lines.push(csvRow([
      '', driverLabel(d), d.info ? d.info.teamName : '', formatLap(d.fastestLap),
      fixed(d.avgCleanPace), d.lapsCompleted, d.maxSpeed ?? ''
    ]));
  }
  lines.push('');

  lines.push(csvRow(['Mejores sectores (s)', driverLabel(driver1), driverLabel(driver2), 'Diferencia']));
  for (const s of sectors) lines.push(csvRow([s.sector, fixed(s.d1), fixed(s.d2), signed(s.delta)]));
  lines.push(csvRow(['Velocidad punta (km/h)', speedTrap.d1 ?? '', speedTrap.d2 ?? '', speedTrap.delta ?? '']));
  lines.push('');

  lines.push(csvRow(['Stints', 'Piloto', 'Numero', 'Compuesto', 'Vuelta inicial', 'Vuelta final', 'Degradacion (s/vuelta)']));
  for (const d of [driver1, driver2]) {
    for (const st of d.stints) {
      lines.push(csvRow(['', driverLabel(d), st.stintNumber, st.compound, st.lapStart, st.lapEnd, fixed(st.degradationSecPerLap)]));
    }
  }
  lines.push('');

  if (weather) {
    lines.push(csvRow(['Clima', 'Minimo', 'Media', 'Maximo']));
    lines.push(csvRow(['Temperatura de asfalto (C)', weather.trackTemperature?.min, weather.trackTemperature?.avg, weather.trackTemperature?.max]));
    lines.push(csvRow(['Temperatura del aire (C)', weather.airTemperature?.min, weather.airTemperature?.avg, weather.airTemperature?.max]));
    lines.push(csvRow(['Humedad (%)', weather.humidity?.min, weather.humidity?.avg, weather.humidity?.max]));
    lines.push(csvRow(['Lluvia', weather.rainfall ? 'Si' : 'No', `${weather.rainfallPct}%`, '']));
    lines.push('');
  }

  lines.push(csvRow([
    'Vuelta', `Tiempo ${driverLabel(driver1)}`, 'Compuesto', 'S1', 'S2', 'S3',
    `Tiempo ${driverLabel(driver2)}`, 'Compuesto', 'S1', 'S2', 'S3',
    'Delta vuelta', 'Delta acumulado', 'Boxes', 'Neutralizada', 'Vuelta limpia'
  ]));
  for (const lap of comparisonLaps) {
    lines.push(csvRow([
      lap.lapNumber,
      fixed(lap.d1Time), lap.d1Compound, fixed(lap.d1S1), fixed(lap.d1S2), fixed(lap.d1S3),
      fixed(lap.d2Time), lap.d2Compound, fixed(lap.d2S1), fixed(lap.d2S2), fixed(lap.d2S3),
      signed(lap.lapDelta), signed(lap.gapRunning),
      lap.d1Pit || lap.d2Pit ? 'Si' : 'No', lap.isNeutral ? 'Si' : 'No', lap.isCleanLap ? 'Si' : 'No'
    ]));
  }

  return Buffer.from(`\uFEFF${lines.join('\r\n')}\r\n`, 'utf8');
}

function drawTable(doc, columns, rows, { rowHeight = 14, fontSize = 8, font = 'Courier' } = {}) {
  const left = doc.page.margins.left;
  const bottom = doc.page.height - doc.page.margins.bottom;

  const drawHeader = () => {
    let x = left;
    doc.font('Courier-Bold').fontSize(fontSize).fillColor('#444444');
    for (const col of columns) {
      doc.text(col.label, x, doc.y, { width: col.width, align: col.align || 'left', lineBreak: false });
      x += col.width;
    }
    const y = doc.y + rowHeight - 3;
    doc.moveTo(left, y).lineTo(left + columns.reduce((s, c) => s + c.width, 0), y).strokeColor('#999999').lineWidth(0.5).stroke();
    doc.y = y + 3;
  };

  drawHeader();
  for (const row of rows) {
    if (doc.y + rowHeight > bottom) {
      doc.addPage();
      drawHeader();
    }
    const y = doc.y;
    let x = left;
    doc.font(font).fontSize(fontSize);
    for (const col of columns) {
      const value = row[col.key];
      doc.fillColor(col.color ? col.color(row) : '#111111');
      doc.text(value === null || value === undefined ? '' : String(value), x, y, {
        width: col.width,
        align: col.align || 'left',
        lineBreak: false
      });
      x += col.width;
    }
    doc.y = y + rowHeight;
  }
  doc.moveDown(0.6);
}

function sectionTitle(doc, text) {
  if (doc.y > doc.page.height - 120) doc.addPage();
  doc.font('Helvetica-Bold').fontSize(10).fillColor('#E10600').text(text.toUpperCase(), doc.page.margins.left, doc.y);
  doc.moveDown(0.4);
}

function generateComparisonPdf(data) {
  const { driver1, driver2, sectors, speedTrap, weather, comparisonLaps, session, raceControl } = data;

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 36, info: { Title: 'PitWall - Comparativa de telemetria', Author: 'PitWall' } });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const contentWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;

    doc.rect(0, 0, doc.page.width, 64).fill('#0B0B0D');
    doc.rect(0, 64, doc.page.width, 2).fill('#E10600');
    doc.font('Courier-Bold').fontSize(18).fillColor('#F4F4F6').text('PITWALL', doc.page.margins.left, 20);
    doc.font('Helvetica').fontSize(9).fillColor('#8A8D93').text('Informe de telemetria head-to-head', doc.page.margins.left, 42);
    doc.y = 82;

    doc.font('Helvetica-Bold').fontSize(12).fillColor('#111111').text(sessionTitle(session), doc.page.margins.left, doc.y);
    doc.font('Helvetica').fontSize(8).fillColor('#555555')
      .text(`Inicio de sesion (UTC): ${session ? session.dateStart : 'sin datos'}   |   Generado: ${new Date().toISOString()}`);
    doc.moveDown(1);

    sectionTitle(doc, 'Resumen de pilotos');
    drawTable(
      doc,
      [
        { key: 'driver', label: 'PILOTO', width: 90 },
        { key: 'team', label: 'ESCUDERIA', width: 130 },
        { key: 'fastest', label: 'V. RAPIDA', width: 70, align: 'right' },
        { key: 'pace', label: 'RITMO LIMPIO', width: 80, align: 'right' },
        { key: 'laps', label: 'VTAS', width: 40, align: 'right' },
        { key: 'speed', label: 'PUNTA KM/H', width: 70, align: 'right' }
      ],
      [driver1, driver2].map((d) => ({
        driver: driverLabel(d),
        team: d.info ? d.info.teamName : '',
        fastest: formatLap(d.fastestLap),
        pace: d.avgCleanPace ? `${fixed(d.avgCleanPace)}s` : '--',
        laps: d.lapsCompleted,
        speed: d.maxSpeed ?? '--'
      }))
    );

    sectionTitle(doc, 'Mejores sectores y velocidad punta');
    const statusColor = (key) => (row) => STATUS_COLORS[row[key]] || '#111111';
    drawTable(
      doc,
      [
        { key: 'name', label: 'SECTOR', width: 110 },
        { key: 'd1', label: driverLabel(driver1), width: 90, align: 'right', color: statusColor('d1Status') },
        { key: 'd2', label: driverLabel(driver2), width: 90, align: 'right', color: statusColor('d2Status') },
        { key: 'delta', label: 'DIFERENCIA', width: 90, align: 'right' }
      ],
      [
        ...sectors.map((s) => ({ name: s.sector, d1: fixed(s.d1), d2: fixed(s.d2), delta: signed(s.delta), d1Status: s.d1Status, d2Status: s.d2Status })),
        { name: 'SPEED TRAP', d1: speedTrap.d1 ?? '--', d2: speedTrap.d2 ?? '--', delta: signed(speedTrap.delta, 0), d1Status: speedTrap.d1Status, d2Status: speedTrap.d2Status }
      ]
    );
    doc.font('Helvetica').fontSize(7).fillColor('#666666')
      .text('Morado: mejor valor de la pareja. Verde: rival a menos de 0.100 s (1 km/h en velocidad). Amarillo: resto.');
    doc.moveDown(0.8);

    sectionTitle(doc, 'Estrategia de neumaticos');
    const stintRows = [];
    for (const d of [driver1, driver2]) {
      for (const st of d.stints) {
        stintRows.push({
          driver: driverLabel(d),
          stint: st.stintNumber,
          compound: `[${COMPOUND_LETTER[st.compound] || '?'}] ${st.compound}`,
          laps: `${st.lapStart}-${st.lapEnd}`,
          count: st.lapCount,
          deg: st.degradationSecPerLap === null ? '--' : `${signed(st.degradationSecPerLap)} s/vta`
        });
      }
    }
    if (stintRows.length) {
      drawTable(
        doc,
        [
          { key: 'driver', label: 'PILOTO', width: 90 },
          { key: 'stint', label: 'STINT', width: 45, align: 'right' },
          { key: 'compound', label: 'COMPUESTO', width: 120 },
          { key: 'laps', label: 'VUELTAS', width: 70, align: 'right' },
          { key: 'count', label: 'TOTAL', width: 45, align: 'right' },
          { key: 'deg', label: 'DEGRADACION', width: 100, align: 'right' }
        ],
        stintRows
      );
    } else {
      doc.font('Helvetica').fontSize(9).fillColor('#555555').text('Sin datos de stints para esta sesion.');
      doc.moveDown(0.6);
    }

    sectionTitle(doc, 'Condiciones de pista');
    if (weather) {
      const range = (stat, unit) => (stat ? `${stat.min} / ${fixed(stat.avg, 1)} / ${stat.max} ${unit}` : '--');
      doc.font('Courier').fontSize(8).fillColor('#111111');
      doc.text(`Asfalto (min/media/max):  ${range(weather.trackTemperature, 'C')}`);
      doc.text(`Aire (min/media/max):     ${range(weather.airTemperature, 'C')}`);
      doc.text(`Humedad (min/media/max):  ${range(weather.humidity, '%')}`);
      doc.text(`Lluvia:                   ${weather.rainfall ? `Si (${weather.rainfallPct}% de las muestras)` : 'No'}`);
    } else {
      doc.font('Helvetica').fontSize(9).fillColor('#555555').text('Sin datos meteorologicos para esta sesion.');
    }
    if (raceControl && raceControl.neutralizedRanges.length) {
      const ranges = raceControl.neutralizedRanges
        .map((r) => `${r.type} vueltas ${r.startLap}-${r.endLap ?? 'fin'}`)
        .join(', ');
      doc.font('Courier').fontSize(8).fillColor('#111111').text(`Neutralizaciones:        ${ranges}`);
    }
    doc.moveDown(0.8);

    sectionTitle(doc, 'Tiempos vuelta a vuelta');
    drawTable(
      doc,
      [
        { key: 'lap', label: 'VTA', width: 30, align: 'right' },
        { key: 't1', label: driverLabel(driver1), width: 70, align: 'right' },
        { key: 'c1', label: 'C', width: 18, align: 'center' },
        { key: 't2', label: driverLabel(driver2), width: 70, align: 'right' },
        { key: 'c2', label: 'C', width: 18, align: 'center' },
        { key: 'delta', label: 'DELTA', width: 62, align: 'right', color: (r) => (r.deltaRaw === null ? '#111111' : r.deltaRaw < 0 ? '#15803D' : '#B91C1C') },
        { key: 'gap', label: 'ACUMULADO', width: 72, align: 'right' },
        { key: 'flags', label: 'ESTADO', width: contentWidth - 340 }
      ],
      comparisonLaps.map((lap) => ({
        lap: lap.lapNumber,
        t1: formatLap(lap.d1Time),
        c1: COMPOUND_LETTER[lap.d1Compound] || '?',
        t2: formatLap(lap.d2Time),
        c2: COMPOUND_LETTER[lap.d2Compound] || '?',
        delta: signed(lap.lapDelta),
        deltaRaw: lap.lapDelta,
        gap: signed(lap.gapRunning),
        flags: [lap.d1Pit || lap.d2Pit ? 'BOXES' : null, lap.isNeutral ? 'SC/VSC' : null].filter(Boolean).join(' ')
      })),
      { rowHeight: 11, fontSize: 7.5 }
    );

    doc.end();
  });
}

module.exports = { generateComparisonCsv, generateComparisonPdf, formatLap };
