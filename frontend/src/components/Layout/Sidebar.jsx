import React from 'react';
import { LayoutDashboard, GitCompare, Trophy, UserCheck, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function Sidebar({ activeTab, onSelectTab, mobileOpen, onCloseMobile }) {
  const { isAdmin } = useAuth();

  const items = [
    { id: 'paddock', code: '01', label: 'Mi Paddock', icon: LayoutDashboard },
    { id: 'telemetry', code: '02', label: 'Telemetría H2H', icon: GitCompare },
    { id: 'porra', code: '03', label: 'Pit-Stops y Porra', icon: Trophy },
    { id: 'profile', code: '04', label: 'Cuenta y Análisis', icon: UserCheck }
  ];

  if (isAdmin) {
    items.push({ id: 'admin', code: '05', label: 'Administración', icon: ShieldCheck });
  }

  const handleSelect = (id) => {
    onSelectTab(id);
    if (onCloseMobile) onCloseMobile();
  };

  const navContent = (
    <nav aria-label="Navegación principal" className="flex flex-col h-full justify-between py-3">
      <div className="space-y-1 px-2">
        <div className="px-2 pb-2 font-mono text-[10px] uppercase tracking-wider text-[#8A8D93]">
          MÓDULOS
        </div>
        {items.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`w-full flex items-center gap-2.5 px-2.5 py-2.5 font-mono text-xs transition-colors border-l-2 text-left ${
                active
                  ? 'bg-[#121316] border-[#E10600] text-[#F4F4F6] font-semibold'
                  : 'border-transparent text-[#8A8D93] hover:text-[#F4F4F6] hover:bg-[#121316]/60'
              }`}
            >
              <span className={`text-[10px] tabular-nums ${active ? 'text-[#E10600]' : 'text-[#52555C]'}`}>
                {item.code}
              </span>
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#E10600]' : 'text-[#8A8D93]'}`} strokeWidth={1.5} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      <div className="px-4 pt-4 border-t border-[#262629] font-mono text-[10px] text-[#8A8D93] space-y-1">
        <div className="uppercase tracking-wider text-[#F4F4F6]">PITWALL TELEMETRY</div>
        <div>OpenF1 & Jolpica-F1</div>
        <div>Horario local: Europe/Madrid</div>
      </div>
    </nav>
  );

  return (
    <>
      <aside className="hidden lg:block w-52 shrink-0 bg-[#0B0B0D] border-r border-[#262629] min-h-[calc(100vh-5rem)]">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="w-64 bg-[#0B0B0D] border-r border-[#262629] h-full flex flex-col">
            <div className="px-3 py-2.5 border-b border-[#262629] flex items-center justify-between">
              <span className="font-mono text-xs font-bold tracking-wider text-[#F4F4F6]">
                NAVEGACIÓN
              </span>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Cerrar menú lateral"
                className="p-1 bg-[#121316] border border-[#262629] text-[#F4F4F6]"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{navContent}</div>
          </div>
          <button
            type="button"
            aria-label="Cerrar menú lateral"
            onClick={onCloseMobile}
            className="flex-1 bg-black/70"
          />
        </div>
      )}
    </>
  );
}
