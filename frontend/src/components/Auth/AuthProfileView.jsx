import React, { useState, useEffect, useCallback } from 'react';
import { User, KeyRound, Mail, AlertCircle, CheckCircle2, Trash2, Edit3, ArrowRightLeft, Save, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { AVATAR_COLORS } from '../../utils/f1Colors';

export function AuthProfileView({ onOpenComparison }) {
  const { user, stats, login, register, logout, updateProfile, changePassword, refreshUser } = useAuth();

  const [mode, setMode] = useState('login');
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [authFeedback, setAuthFeedback] = useState(null);

  // Perfil autenticado
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState('#E10600');
  const [profileFeedback, setProfileFeedback] = useState(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwdFeedback, setPwdFeedback] = useState(null);

  const [comparisons, setComparisons] = useState([]);
  const [editingCompId, setEditingCompId] = useState(null);
  const [compTitle, setCompTitle] = useState('');
  const [compNotes, setCompNotes] = useState('');
  const [porraHistory, setPorraHistory] = useState([]);

  const loadAccountLists = useCallback(() => {
    if (!user) return;
    api.getSavedComparisons().then((r) => setComparisons(r.comparisons || [])).catch(() => {});
    api.getMyPredictionHistory().then((r) => setPorraHistory(r.predictions || [])).catch(() => {});
  }, [user]);

  useEffect(() => {
    if (user) {
      setEditName(user.nombre);
      setEditColor(user.avatarColor || '#E10600');
      loadAccountLists();
    }
  }, [user, loadAccountLists]);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthFeedback(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(nombre, email, password);
      }
    } catch (err) {
      setAuthFeedback({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileFeedback(null);
    try {
      await updateProfile({ nombre: editName, avatarColor: editColor });
      await refreshUser();
      setProfileFeedback({ type: 'success', text: 'Datos del perfil actualizados.' });
    } catch (err) {
      setProfileFeedback({ type: 'error', text: err.message });
    }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    setPwdFeedback(null);
    try {
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setPwdFeedback({ type: 'success', text: 'Contraseña actualizada correctamente.' });
    } catch (err) {
      setPwdFeedback({ type: 'error', text: err.message });
    }
  };

  const saveCompEdit = async (id) => {
    try {
      await api.updateComparison(id, { titulo: compTitle, notasAnalisis: compNotes });
      setEditingCompId(null);
      loadAccountLists();
    } catch (err) {
      setProfileFeedback({ type: 'error', text: err.message });
    }
  };

  const removeComparison = async (id) => {
    try {
      await api.deleteComparison(id);
      loadAccountLists();
      refreshUser();
    } catch (err) {
      setProfileFeedback({ type: 'error', text: err.message });
    }
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto mt-4">
        <section className="bg-[#121316] border border-[#262629] p-6" aria-label="Acceso a PitWall">
          <div role="tablist" aria-label="Acceso o registro" className="flex border-b border-[#262629] mb-6">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => { setMode('login'); setAuthFeedback(null); }}
              className={`flex-1 py-2 font-mono text-xs font-bold uppercase tracking-wider border-b-2 transition-colors ${
                mode === 'login'
                  ? 'border-[#E10600] text-[#F4F4F6] bg-[#0B0B0D]'
                  : 'border-transparent text-[#8A8D93] hover:text-[#F4F4F6]'
              }`}
            >
              INICIAR SESIÓN
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => { setMode('register'); setAuthFeedback(null); }}
              className={`flex-1 py-2 font-mono text-xs font-bold uppercase tracking-wider border-b-2 transition-colors ${
                mode === 'register'
                  ? 'border-[#E10600] text-[#F4F4F6] bg-[#0B0B0D]'
                  : 'border-transparent text-[#8A8D93] hover:text-[#F4F4F6]'
              }`}
            >
              CREAR CUENTA
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="auth-name" className="block font-mono text-[10px] uppercase tracking-wider text-[#8A8D93] mb-1">
                  NOMBRE COMPLETO
                </label>
                <div className="relative">
                  <input
                    id="auth-name"
                    type="text"
                    required
                    minLength={2}
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    placeholder="Nombre y apellidos"
                    className="w-full bg-[#0B0B0D] border border-[#262629] text-[#F4F4F6] font-mono text-xs px-3 py-2 pr-8"
                  />
                  <User className="w-3.5 h-3.5 text-[#52555C] absolute right-2.5 top-2.5" strokeWidth={1.5} />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block font-mono text-[10px] uppercase tracking-wider text-[#8A8D93] mb-1">
                CORREO ELECTRÓNICO
              </label>
              <div className="relative">
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nombre@dominio.es"
                  className="w-full bg-[#0B0B0D] border border-[#262629] text-[#F4F4F6] font-mono text-xs px-3 py-2 pr-8"
                />
                <Mail className="w-3.5 h-3.5 text-[#52555C] absolute right-2.5 top-2.5" strokeWidth={1.5} />
              </div>
            </div>

            <div>
              <label htmlFor="auth-password" className="block font-mono text-[10px] uppercase tracking-wider text-[#8A8D93] mb-1">
                CONTRASEÑA
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={mode === 'register' ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 8 caracteres (letra y número)"
                  className="w-full bg-[#0B0B0D] border border-[#262629] text-[#F4F4F6] font-mono text-xs px-3 py-2 pr-8"
                />
                <KeyRound className="w-3.5 h-3.5 text-[#52555C] absolute right-2.5 top-2.5" strokeWidth={1.5} />
              </div>
            </div>

            {authFeedback && (
              <div className="p-2.5 bg-[#E10600]/10 border border-[#E10600]/40 text-[#E10600] font-mono text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{authFeedback.text}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 bg-[#E10600] hover:bg-[#b50500] text-white font-mono text-xs font-semibold uppercase tracking-wider transition-colors disabled:opacity-50"
            >
              {submitting ? 'PROCESANDO...' : mode === 'login' ? 'INICIAR SESIÓN' : 'CREAR CUENTA'}
            </button>
          </form>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Cabecera y KPIs de cuenta */}
      <section className="bg-[#121316] border border-[#262629] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#262629] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#0B0B0D] border border-[#262629] flex items-center justify-center">
              <span className="w-4 h-4" style={{ backgroundColor: user.avatarColor || '#E10600' }} aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-sans font-bold text-lg text-[#F4F4F6]">{user.nombre}</h2>
                <span className={`font-mono text-[10px] uppercase font-bold px-2 py-0.5 border ${
                  user.rol === 'ADMIN'
                    ? 'bg-[#E10600]/20 text-[#E10600] border-[#E10600]/40'
                    : 'bg-[#0B0B0D] text-[#8A8D93] border-[#262629]'
                }`}>
                  {user.rol}
                </span>
              </div>
              <p className="font-mono text-xs text-[#8A8D93]">{user.email}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={logout}
            className="font-mono text-xs px-4 py-2 bg-[#0B0B0D] hover:bg-[#E10600] text-[#8A8D93] hover:text-white border border-[#262629] transition-colors"
          >
            CERRAR SESIÓN
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs">
          <div className="bg-[#0B0B0D] border border-[#262629] p-3">
            <span className="text-[10px] uppercase text-[#8A8D93] block">PILOTOS FIJADOS</span>
            <span className="text-xl font-bold text-[#F4F4F6] tabular-nums">{stats?.favoriteDrivers ?? 0}</span>
          </div>
          <div className="bg-[#0B0B0D] border border-[#262629] p-3">
            <span className="text-[10px] uppercase text-[#8A8D93] block">ESCUDERÍAS</span>
            <span className="text-xl font-bold text-[#F4F4F6] tabular-nums">{stats?.favoriteConstructors ?? 0}</span>
          </div>
          <div className="bg-[#0B0B0D] border border-[#262629] p-3">
            <span className="text-[10px] uppercase text-[#8A8D93] block">ANÁLISIS GUARDADOS</span>
            <span className="text-xl font-bold text-[#F4F4F6] tabular-nums">{comparisons.length}</span>
          </div>
          <div className="bg-[#0B0B0D] border border-[#262629] p-3">
            <span className="text-[10px] uppercase text-[#8A8D93] block">PUNTOS PORRA</span>
            <span className="text-xl font-bold text-[#22C55E] tabular-nums">{stats?.porraPoints ?? 0}</span>
          </div>
        </div>
      </section>

      {/* Edicion de perfil y cambio de contrasena */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-[#121316] border border-[#262629] p-4 space-y-4">
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F4F4F6] border-b border-[#262629] pb-2">
            EDITAR PERFIL
          </h3>
          <form onSubmit={handleProfileSave} className="space-y-3">
            <div>
              <label htmlFor="profile-name" className="block font-mono text-[10px] uppercase text-[#8A8D93] mb-1">
                NOMBRE
              </label>
              <input
                id="profile-name"
                type="text"
                required
                minLength={2}
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full bg-[#0B0B0D] border border-[#262629] text-[#F4F4F6] font-mono text-xs px-3 py-2"
              />
            </div>

            <div>
              <span className="block font-mono text-[10px] uppercase text-[#8A8D93] mb-1.5">
                COLOR DE IDENTIFICADOR
              </span>
              <div className="flex flex-wrap gap-2">
                {AVATAR_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Color ${c}`}
                    onClick={() => setEditColor(c)}
                    className={`w-7 h-7 border ${editColor === c ? 'border-white scale-110' : 'border-[#262629]'}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            {profileFeedback && (
              <div className={`p-2 font-mono text-xs border flex items-center gap-2 ${
                profileFeedback.type === 'error'
                  ? 'bg-[#E10600]/10 border-[#E10600]/40 text-[#E10600]'
                  : 'bg-[#22C55E]/10 border-[#22C55E]/40 text-[#22C55E]'
              }`}>
                {profileFeedback.type === 'error' ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                <span>{profileFeedback.text}</span>
              </div>
            )}

            <button
              type="submit"
              className="px-4 py-2 bg-[#181A1F] hover:bg-[#E10600] text-[#F4F4F6] border border-[#262629] font-mono text-xs font-semibold uppercase transition-colors"
            >
              GUARDAR CAMBIOS
            </button>
          </form>
        </section>

        <section className="bg-[#121316] border border-[#262629] p-4 space-y-4">
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F4F4F6] border-b border-[#262629] pb-2">
            SEGURIDAD Y CONTRASEÑA
          </h3>
          <form onSubmit={handlePasswordSave} className="space-y-3">
            <div>
              <label htmlFor="pwd-current" className="block font-mono text-[10px] uppercase text-[#8A8D93] mb-1">
                CONTRASEÑA ACTUAL
              </label>
              <input
                id="pwd-current"
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full bg-[#0B0B0D] border border-[#262629] text-[#F4F4F6] font-mono text-xs px-3 py-2"
              />
            </div>

            <div>
              <label htmlFor="pwd-new" className="block font-mono text-[10px] uppercase text-[#8A8D93] mb-1">
                NUEVA CONTRASEÑA (MÍN. 8 CARACTERES, LETRA Y NÚMERO)
              </label>
              <input
                id="pwd-new"
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full bg-[#0B0B0D] border border-[#262629] text-[#F4F4F6] font-mono text-xs px-3 py-2"
              />
            </div>

            {pwdFeedback && (
              <div className={`p-2 font-mono text-xs border flex items-center gap-2 ${
                pwdFeedback.type === 'error'
                  ? 'bg-[#E10600]/10 border-[#E10600]/40 text-[#E10600]'
                  : 'bg-[#22C55E]/10 border-[#22C55E]/40 text-[#22C55E]'
              }`}>
                {pwdFeedback.type === 'error' ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                <span>{pwdFeedback.text}</span>
              </div>
            )}

            <button
              type="submit"
              className="px-4 py-2 bg-[#181A1F] hover:bg-[#E10600] text-[#F4F4F6] border border-[#262629] font-mono text-xs font-semibold uppercase transition-colors"
            >
              ACTUALIZAR CONTRASEÑA
            </button>
          </form>
        </section>
      </div>

      {/* Mis comparativas guardadas (CRUD completo) */}
      <section className="bg-[#121316] border border-[#262629] p-4 space-y-3">
        <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F4F4F6] border-b border-[#262629] pb-2">
          MIS COMPARATIVAS DE TELEMETRÍA ({comparisons.length})
        </h3>

        {comparisons.length === 0 ? (
          <p className="font-mono text-xs text-[#8A8D93]">No has guardado ninguna comparativa todavía.</p>
        ) : (
          <div className="space-y-2">
            {comparisons.map((c) => (
              <div key={c.id} className="bg-[#0B0B0D] border border-[#262629] p-3">
                {editingCompId === c.id ? (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={compTitle}
                      onChange={(e) => setCompTitle(e.target.value)}
                      className="w-full bg-[#121316] border border-[#262629] text-xs font-mono px-2.5 py-1.5 text-[#F4F4F6]"
                    />
                    <textarea
                      rows={2}
                      value={compNotes}
                      onChange={(e) => setCompNotes(e.target.value)}
                      placeholder="Notas de análisis..."
                      className="w-full bg-[#121316] border border-[#262629] text-xs font-mono px-2.5 py-1.5 text-[#F4F4F6]"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => saveCompEdit(c.id)}
                        className="px-3 py-1 bg-[#22C55E] text-[#0B0B0D] font-mono text-[11px] font-bold flex items-center gap-1"
                      >
                        <Save className="w-3 h-3" /> GUARDAR
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingCompId(null)}
                        className="px-3 py-1 bg-[#121316] border border-[#262629] text-[#8A8D93] font-mono text-[11px] flex items-center gap-1"
                      >
                        <X className="w-3 h-3" /> CANCELAR
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0 flex-1">
                      <h4 className="font-sans font-bold text-sm text-[#F4F4F6]">{c.titulo}</h4>
                      <div className="font-mono text-[11px] text-[#8A8D93] tabular-nums">
                        Temporada {c.temporada} | Sesión {c.sessionKey} | Pilotos #{c.driver1Id} vs #{c.driver2Id}
                      </div>
                      {c.notasAnalisis && (
                        <p className="text-xs text-[#F4F4F6]/80 pt-1">{c.notasAnalisis}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenComparison({ sessionKey: c.sessionKey, driver1: c.driver1Id, driver2: c.driver2Id })}
                        aria-label={`Abrir ${c.titulo} en Telemetría`}
                        className="px-2.5 py-1.5 bg-[#121316] hover:bg-[#E10600] text-[#F4F4F6] border border-[#262629] font-mono text-[10px] flex items-center gap-1"
                      >
                        <ArrowRightLeft className="w-3 h-3" /> ABRIR
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCompId(c.id);
                          setCompTitle(c.titulo);
                          setCompNotes(c.notasAnalisis || '');
                        }}
                        aria-label={`Editar ${c.titulo}`}
                        className="p-1.5 bg-[#121316] hover:bg-[#181A1F] text-[#8A8D93] hover:text-[#F4F4F6] border border-[#262629]"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeComparison(c.id)}
                        aria-label={`Eliminar ${c.titulo}`}
                        className="p-1.5 bg-[#121316] hover:bg-[#E10600] text-[#8A8D93] hover:text-white border border-[#262629]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Historial de porras */}
      <section className="bg-[#121316] border border-[#262629]" aria-label="Historial de porras">
        <div className="p-3 border-b border-[#262629] flex items-center justify-between">
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F4F4F6]">
            HISTORIAL DE PRONÓSTICOS ({porraHistory.length})
          </h3>
        </div>
        {porraHistory.length === 0 ? (
          <p className="p-4 font-mono text-xs text-[#8A8D93]">Sin pronósticos registrados.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs border-collapse">
              <thead>
                <tr className="bg-[#0B0B0D] border-b border-[#262629] text-[10px] uppercase text-[#8A8D93]">
                  <th className="py-2 px-3">EVENTO</th>
                  <th className="py-2 px-3">P1 / P2 / P3</th>
                  <th className="py-2 px-3">V. RÁPIDA</th>
                  <th className="py-2 px-3 text-center">ESTADO</th>
                  <th className="py-2 px-3 text-right">PUNTOS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#262629]/60">
                {porraHistory.map((p) => (
                  <tr key={p.id} className="hover:bg-[#181A1F]">
                    <td className="py-2 px-3 tabular-nums">
                      {p.temporada} R{String(p.gpRound).padStart(2, '0')} {p.raceName ? `— ${p.raceName}` : ''}
                    </td>
                    <td className="py-2 px-3 text-[#F4F4F6]">
                      {p.p1DriverId} / {p.p2DriverId} / {p.p3DriverId}
                    </td>
                    <td className="py-2 px-3 text-[#A855F7]">{p.fastestLapDriverId || '--'}</td>
                    <td className="py-2 px-3 text-center">
                      <span className={`px-1.5 py-0.5 text-[10px] border ${
                        p.status === 'EVALUADA'
                          ? 'bg-[#22C55E]/10 border-[#22C55E]/40 text-[#22C55E]'
                          : 'bg-[#EAB308]/10 border-[#EAB308]/40 text-[#EAB308]'
                      }`}>
                        {p.status}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-right font-bold tabular-nums text-[#F4F4F6]">
                      {p.points ?? '--'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
