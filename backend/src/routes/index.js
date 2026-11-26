const express = require('express');
const schemas = require('../schemas');
const { validate } = require('../middlewares/validate');
const { authenticateToken, optionalAuth, requireRole } = require('../middlewares/auth');
const { authLimiter } = require('../middlewares/rateLimit');
const authController = require('../controllers/authController');
const f1Controller = require('../controllers/f1Controller');
const telemetryController = require('../controllers/telemetryController');
const paddockController = require('../controllers/paddockController');
const comparisonsController = require('../controllers/comparisonsController');
const predictionsController = require('../controllers/predictionsController');
const adminController = require('../controllers/adminController');

const auth = express.Router();
auth.post('/register', authLimiter, validate(schemas.auth.register), authController.register);
auth.post('/login', authLimiter, validate(schemas.auth.login), authController.login);
auth.post('/logout', authController.logout);
auth.get('/profile', authenticateToken, authController.getProfile);
auth.patch('/profile', authenticateToken, validate(schemas.auth.updateProfile), authController.updateProfile);
auth.put('/password', authenticateToken, validate(schemas.auth.changePassword), authController.changePassword);

const f1 = express.Router();
f1.get('/standings/drivers', validate(schemas.f1.season), f1Controller.driverStandings);
f1.get('/standings/constructors', validate(schemas.f1.season), f1Controller.constructorStandings);
f1.get('/calendar', validate(schemas.f1.season), f1Controller.calendar);
f1.get('/progression', validate(schemas.f1.season), f1Controller.progression);
f1.get('/results/:season/:round', validate(schemas.f1.results), f1Controller.raceResults);
f1.get('/qualifying/:season/:round', validate(schemas.f1.round), f1Controller.qualifyingResults);

const telemetry = express.Router();
telemetry.get('/sessions', validate(schemas.telemetry.sessions), telemetryController.sessions);
telemetry.get('/sessions/:sessionKey/drivers', validate(schemas.telemetry.session), telemetryController.sessionDrivers);
telemetry.get('/sessions/:sessionKey/h2h', validate(schemas.telemetry.headToHead), telemetryController.headToHead);
telemetry.get('/sessions/:sessionKey/h2h/export', optionalAuth, validate(schemas.telemetry.export), telemetryController.exportHeadToHead);
telemetry.get('/sessions/:sessionKey/stints', validate(schemas.telemetry.byDriver), telemetryController.stints);
telemetry.get('/sessions/:sessionKey/pits', validate(schemas.telemetry.byDriver), telemetryController.pits);
telemetry.get('/sessions/:sessionKey/weather', validate(schemas.telemetry.session), telemetryController.weather);
telemetry.get('/sessions/:sessionKey/race-control', validate(schemas.telemetry.session), telemetryController.raceControl);

const paddock = express.Router();
paddock.use(authenticateToken);
paddock.get('/favorites', paddockController.getFavorites);
paddock.post('/favorites/driver', validate(schemas.paddock.toggleDriver), paddockController.toggleDriver);
paddock.put('/favorites/drivers/reorder', validate(schemas.paddock.reorder), paddockController.reorderDrivers);
paddock.post('/favorites/constructor', validate(schemas.paddock.toggleConstructor), paddockController.toggleConstructor);

const comparisons = express.Router();
comparisons.use(authenticateToken);
comparisons.get('/', comparisonsController.list);
comparisons.post('/', validate(schemas.comparisons.create), comparisonsController.create);
comparisons.patch('/:id', validate(schemas.comparisons.update), comparisonsController.update);
comparisons.delete('/:id', validate(schemas.comparisons.byId), comparisonsController.remove);

const predictions = express.Router();
predictions.get('/leaderboard', predictionsController.leaderboard);
predictions.get('/my-history', authenticateToken, predictionsController.history);
predictions.get('/user/:temporada/:round', authenticateToken, validate(schemas.predictions.byRound), predictionsController.getForRound);
predictions.post('/', authenticateToken, validate(schemas.predictions.save), predictionsController.save);

const admin = express.Router();
admin.use(authenticateToken, requireRole('ADMIN'));
admin.get('/users', adminController.listUsers);
admin.patch('/users/:id/role', validate(schemas.admin.role), adminController.changeRole);
admin.patch('/users/:id/status', validate(schemas.admin.status), adminController.changeStatus);
admin.post('/porra/evaluate', validate(schemas.admin.evaluate), adminController.evaluatePorra);
admin.get('/system/status', adminController.systemStatus);
admin.delete('/cache', validate(schemas.admin.purgeCache), adminController.purgeCache);
admin.get('/audit-logs', validate(schemas.admin.auditLogs), adminController.auditLogs);

module.exports = { auth, f1, telemetry, paddock, comparisons, predictions, admin };
