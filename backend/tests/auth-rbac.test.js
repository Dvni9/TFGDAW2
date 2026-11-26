const request = require('supertest');
const db = require('../src/db');
const { PASSWORD, ADMIN_EMAIL, USER_EMAIL, buildApp, loginAs, bearer } = require('./helpers');

describe('Autenticacion, perfil y RBAC', () => {
  let app;

  beforeEach(async () => {
    app = await buildApp();
  });

  it('registra un usuario nuevo con rol USER y rechaza correos duplicados con 409', async () => {
    const res = await request(app).post('/api/auth/register').send({
      nombre: 'Laura Navarro Gil',
      email: 'laura.navarro@pitwall.es',
      password: PASSWORD
    });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.rol).toBe('USER');
    expect(res.headers['set-cookie']?.some((c) => c.startsWith('pitwall_session='))).toBe(true);

    const dup = await request(app).post('/api/auth/register').send({
      nombre: 'Laura Duplicada',
      email: 'laura.navarro@pitwall.es',
      password: PASSWORD
    });
    expect(dup.status).toBe(409);
  });

  it('inicia sesion, emite cookie HttpOnly, actualiza ultimo_acceso y permite editar perfil y contrasena', async () => {
    const login = await request(app).post('/api/auth/login').send({
      email: USER_EMAIL,
      password: PASSWORD
    });
    expect(login.status).toBe(200);
    const cookie = login.headers['set-cookie'].find((c) => c.startsWith('pitwall_session='));
    expect(cookie).toContain('HttpOnly');

    const profileRes = await request(app).get('/api/auth/profile').set('Cookie', cookie);
    expect(profileRes.status).toBe(200);
    expect(profileRes.body.user.email).toBe(USER_EMAIL);
    expect(profileRes.body.stats).toHaveProperty('savedComparisons');

    const patchRes = await request(app)
      .patch('/api/auth/profile')
      .set(bearer(login.body.token))
      .send({ nombre: 'Carlos Morales Actualizado', avatarColor: '#27F4D2' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.user.nombre).toBe('Carlos Morales Actualizado');
    expect(patchRes.body.user.avatarColor).toBe('#27F4D2');

    const wrongPwd = await request(app)
      .put('/api/auth/password')
      .set(bearer(login.body.token))
      .send({ currentPassword: 'Incorrecta1', newPassword: 'NuevaPassword2026!' });
    expect(wrongPwd.status).toBe(400);

    const okPwd = await request(app)
      .put('/api/auth/password')
      .set(bearer(login.body.token))
      .send({ currentPassword: PASSWORD, newPassword: 'NuevaPassword2026!' });
    expect(okPwd.status).toBe(200);

    const relogin = await request(app).post('/api/auth/login').send({
      email: USER_EMAIL,
      password: 'NuevaPassword2026!'
    });
    expect(relogin.status).toBe(200);
  });

  it('rechaza peticiones de una cuenta desactivada inmediatamente con 403', async () => {
    const token = await loginAs(app, USER_EMAIL);
    await db.query('UPDATE usuarios SET activo = FALSE WHERE email = $1', [USER_EMAIL]);

    const res = await request(app).get('/api/auth/profile').set(bearer(token));
    expect(res.status).toBe(403);

    const loginRes = await request(app).post('/api/auth/login').send({ email: USER_EMAIL, password: PASSWORD });
    expect(loginRes.status).toBe(403);
  });

  it('protege /api/admin frente a usuarios USER y permite gestiones seguras a ADMIN', async () => {
    const userToken = await loginAs(app, USER_EMAIL);
    const adminToken = await loginAs(app, ADMIN_EMAIL);

    const forbidden = await request(app).get('/api/admin/users').set(bearer(userToken));
    expect(forbidden.status).toBe(403);

    const listRes = await request(app).get('/api/admin/users').set(bearer(adminToken));
    expect(listRes.status).toBe(200);
    expect(listRes.body.count).toBeGreaterThanOrEqual(5);

    const selfStatus = await request(app)
      .patch('/api/admin/users/1/status')
      .set(bearer(adminToken))
      .send({ activo: false });
    expect(selfStatus.status).toBe(400);

    const selfRole = await request(app)
      .patch('/api/admin/users/1/role')
      .set(bearer(adminToken))
      .send({ rol: 'USER' });
    expect(selfRole.status).toBe(400);

    const toggleOther = await request(app)
      .patch('/api/admin/users/2/status')
      .set(bearer(adminToken))
      .send({ activo: false });
    expect(toggleOther.status).toBe(200);
    expect(toggleOther.body.user.activo).toBe(false);

    const changeOtherRole = await request(app)
      .patch('/api/admin/users/3/role')
      .set(bearer(adminToken))
      .send({ rol: 'ADMIN' });
    expect(changeOtherRole.status).toBe(200);
    expect(changeOtherRole.body.user.rol).toBe('ADMIN');
  });
});
