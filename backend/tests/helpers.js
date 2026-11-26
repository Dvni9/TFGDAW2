const request = require('supertest');
const db = require('../src/db');
const cache = require('../src/services/cacheService');
const { createApp } = require('../src/app');

const PASSWORD = 'PitWall2026!';
const ADMIN_EMAIL = 'danielsanmiguel@educa.jcyl.es';
const USER_EMAIL = 'carlos.morales@pitwall.es';

async function buildApp() {
  await db.resetForTests();
  cache.clearMemory();
  return createApp();
}

async function loginAs(app, email, password = PASSWORD) {
  const res = await request(app).post('/api/auth/login').send({ email, password });
  if (res.status !== 200) throw new Error(`Login fallido para ${email}: ${res.status}`);
  return res.body.token;
}

const bearer = (token) => ({ Authorization: `Bearer ${token}` });

// Sustituye el transporte HTTP de un cliente axios por una funcion local.
function stubClient(client, handler) {
  client.defaults.adapter = async (config) => {
    const data = await handler(config);
    return { data, status: 200, statusText: 'OK', headers: {}, config };
  };
}

function failingStatus(status) {
  const err = new Error(`Respuesta ${status}`);
  err.response = { status };
  return err;
}

module.exports = { PASSWORD, ADMIN_EMAIL, USER_EMAIL, buildApp, loginAs, bearer, stubClient, failingStatus };
