import React from 'react';

export function PanelSkeleton({ rows = 5 }) {
  return (
    <div className="bg-[#121316] border border-[#262629] p-4 space-y-3" aria-busy="true" aria-label="Cargando datos">
      <div className="h-4 w-48 bg-[#181A1F] border border-[#262629]" />
      <div className="space-y-2">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="h-8 w-full bg-[#0B0B0D] border border-[#262629]" />
        ))}
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Cargando panel">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-32 bg-[#121316] border border-[#262629]" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <PanelSkeleton rows={8} />
        </div>
        <div className="lg:col-span-1">
          <PanelSkeleton rows={8} />
        </div>
      </div>
    </div>
  );
}
