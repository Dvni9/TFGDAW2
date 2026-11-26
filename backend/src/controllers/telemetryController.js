const config = require('../config/env');
const openf1 = require('../services/openf1Service');
const exporter = require('../services/exportService');
const { HttpError, asyncHandler, clientIp } = require('../utils/http');
const { logAudit } = require('../services/auditService');

const sessions = asyncHandler(async (req, res) => {
  const year = req.query.year || config.defaultSeason;
  const { data, meta } = await openf1.getSessions(year, req.query.sessionName || null);
  res.json({ year: Number(year), count: data.length, sessions: data, meta });
});

const sessionDrivers = asyncHandler(async (req, res) => {
  const { data, meta } = await openf1.getDrivers(req.params.sessionKey);
  res.json({ sessionKey: req.params.sessionKey, count: data.length, drivers: data, meta });
});

const headToHead = asyncHandler(async (req, res) => {
  const { driver1, driver2 } = req.query;
  const { data, meta } = await openf1.getHeadToHeadComparison(req.params.sessionKey, driver1, driver2);
  res.json({ ...data, meta });
});

const exportHeadToHead = asyncHandler(async (req, res) => {
  const { driver1, driver2, format } = req.query;
  const { sessionKey } = req.params;
  const { data } = await openf1.getHeadToHeadComparison(sessionKey, driver1, driver2);
  if (!data.comparisonLaps.length) {
    throw new HttpError(404, 'No hay vueltas registradas para exportar en esta selección');
  }

  const baseName = `pitwall_h2h_${sessionKey}_${driver1}_${driver2}`;
  if (format === 'csv') {
    res.set({
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${baseName}.csv"`
    });
    res.send(exporter.generateComparisonCsv(data));
  } else {
    const pdf = await exporter.generateComparisonPdf(data);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${baseName}.pdf"`,
      'Content-Length': pdf.length
    });
    res.send(pdf);
  }

  if (req.user) {
    await logAudit({ userId: req.user.id, action: 'EXPORT_COMPARISON', entity: 'telemetria', detail: `${format.toUpperCase()} sesión ${sessionKey} (${driver1} vs ${driver2})`, ip: clientIp(req) });
  }
});

const stints = asyncHandler(async (req, res) => {
  const { data, meta } = await openf1.getStints(req.params.sessionKey, req.query.driver || null);
  res.json({ sessionKey: req.params.sessionKey, stints: data, meta });
});

const pits = asyncHandler(async (req, res) => {
  const { data, meta } = await openf1.getPits(req.params.sessionKey, req.query.driver || null);
  res.json({ sessionKey: req.params.sessionKey, pits: data, meta });
});

const weather = asyncHandler(async (req, res) => {
  const { data, meta } = await openf1.getWeather(req.params.sessionKey);
  res.json({ sessionKey: req.params.sessionKey, weather: data, meta });
});

const raceControl = asyncHandler(async (req, res) => {
  const { data, meta } = await openf1.getRaceControl(req.params.sessionKey);
  res.json({ sessionKey: req.params.sessionKey, ...data, meta });
});

module.exports = { sessions, sessionDrivers, headToHead, exportHeadToHead, stints, pits, weather, raceControl };
