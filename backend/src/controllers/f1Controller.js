const config = require('../config/env');
const jolpica = require('../services/jolpicaService');
const { HttpError, asyncHandler } = require('../utils/http');

const seasonOf = (req) => req.query.season || config.defaultSeason;

const driverStandings = asyncHandler(async (req, res) => {
  const season = seasonOf(req);
  const { data, meta } = await jolpica.getDriverStandings(season);
  res.json({ season: Number(season), standings: data, meta });
});

const constructorStandings = asyncHandler(async (req, res) => {
  const season = seasonOf(req);
  const { data, meta } = await jolpica.getConstructorStandings(season);
  res.json({ season: Number(season), standings: data, meta });
});

const calendar = asyncHandler(async (req, res) => {
  const season = seasonOf(req);
  const { data, meta } = await jolpica.getSeasonRaces(season);
  res.json({ season: Number(season), count: data.length, races: data, meta });
});

const raceResults = asyncHandler(async (req, res) => {
  const { season, round } = req.params;
  const { data, meta } = await jolpica.getRaceResults(season, round);
  if (!data) throw new HttpError(404, 'La carrera indicada todavía no tiene resultados');
  res.json({ ...data, meta });
});

const qualifyingResults = asyncHandler(async (req, res) => {
  const { season, round } = req.params;
  const { data, meta } = await jolpica.getQualifyingResults(season, round);
  if (!data) throw new HttpError(404, 'La clasificación indicada todavía no tiene resultados');
  res.json({ ...data, meta });
});

const progression = asyncHandler(async (req, res) => {
  const season = seasonOf(req);
  const { data, meta } = await jolpica.getChampionshipProgression(season);
  res.json({ ...data, meta });
});

module.exports = { driverStandings, constructorStandings, calendar, raceResults, qualifyingResults, progression };
