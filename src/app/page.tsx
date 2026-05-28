"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { initializeACO, runNextIteration } from "../lib/aco/engine";
import { ACOConfig, AntColonyState, Point } from "../lib/aco/types";

// Configuración base por defecto
const DEFAULT_CONFIG: ACOConfig = {
  antsCount: 30,
  alpha: 1.0,
  beta: 2.0,
  evaporationRate: 0.15,
  q: 100,
  initialPheromone: 0.1,
};

const CANVAS_WIDTH = 750;
const CANVAS_HEIGHT = 500;
const NUM_NODES = 20;

export default function LogisticOptimizer() {
  // Configuración del algoritmo como estado reactivo
  const [config, setConfig] = useState<ACOConfig>(DEFAULT_CONFIG);
  const [state, setState] = useState<AntColonyState | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  
  // Referencia para evitar cierres de alcance obsoletos (stale closures) en el intervalo de animación
  const configRef = useRef<ACOConfig>(config);
  const animationRef = useRef<NodeJS.Timeout | null>(null);

  // Sincronizar referencia de configuración
  useEffect(() => {
    configRef.current = config;
  }, [config]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Inicializa el mundo con nodos aleatorios (o dados)
  const handleReset = useCallback((initialNodes?: Point[]) => {
    setIsPlaying(false);
    const initialState = initializeACO(
      initialNodes ? initialNodes.length : NUM_NODES,
      CANVAS_WIDTH,
      CANVAS_HEIGHT,
      configRef.current,
      initialNodes
    );
    setState(initialState);
  }, []);

  const handleExport = () => {
    if (!state) return;
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state.nodes));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href",     dataStr);
    downloadAnchorNode.setAttribute("download", "scenario.json");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const json = JSON.parse(e.target?.result as string);
        if (Array.isArray(json) && json.length > 0 && 'x' in json[0] && 'y' in json[0]) {
          handleReset(json);
        } else {
          alert('Formato de archivo inválido.');
        }
      } catch (error) {
        alert('Error al leer el archivo JSON.');
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) {
        fileInputRef.current.value = '';
    }
  };

  // Inicializar al montar el componente
  useEffect(() => {
    handleReset();
  }, [handleReset]);

  // Bucle del algoritmo (ejecución continua)
  useEffect(() => {
    if (isPlaying) {
      animationRef.current = setInterval(() => {
        setState((prevState) => {
          if (!prevState) return null;
          return runNextIteration(prevState, configRef.current);
        });
      }, 50); // 50ms por generación para una animación fluida
    } else if (animationRef.current) {
      clearInterval(animationRef.current);
    }

    return () => {
      if (animationRef.current) clearInterval(animationRef.current);
    };
  }, [isPlaying]);

  // Auto-stop por estancamiento
  useEffect(() => {
    if (state && state.stagnationCount === 50 && isPlaying) {
      setIsPlaying(false);
    }
  }, [state?.stagnationCount, isPlaying]);

  if (!state) return null;

  // Encontrar el valor máximo de feromona para normalizar la opacidad en el SVG
  const maxPheromone = Math.max(
    ...state.pheromoneMatrix.map((row) => Math.max(...row))
  );

  // Determinar si el algoritmo ya ha comenzado a evolucionar y depositar feromonas
  const isEvolved = maxPheromone > config.initialPheromone * 1.05;

  // Construir la polilínea para la mejor ruta global encontrada
  let bestRoutePoints = "";
  if (state.bestGlobalRoute.length > 0) {
    const points = state.bestGlobalRoute.map((index) => state.nodes[index]);
    bestRoutePoints = points.map((p) => `${p.x},${p.y}`).join(" ");
  }

  // Manejar el cambio de un parámetro individual de configuración
  const handleConfigChange = (key: keyof ACOConfig, value: number) => {
    setConfig((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 p-4 md:p-8 font-sans flex flex-col items-center relative overflow-hidden selection:bg-cyan-500/30">
      
      {/* Background ambient glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-purple-600/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-cyan-600/10 blur-[120px] pointer-events-none" />

      {/* Encabezado Principal */}
      <div className="max-w-7xl w-full mb-6 text-center md:text-left flex flex-col md:flex-row md:items-end justify-between border-b border-slate-800 pb-5 z-10 relative">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center gap-3 justify-center md:justify-start">
            Optimizador Logístico
          </h1>
          <p className="text-sm text-slate-400 mt-1.5 font-medium">
            Simulador avanzado del algoritmo de **Colonia de Hormigas (ACO)** aplicado al enrutamiento de vehículos.
          </p>
        </div>
      </div>

      {/* Grid Dashboard de Dos Columnas */}
      <div className="max-w-7xl w-full flex flex-col xl:flex-row gap-6 items-stretch z-10 relative">
        
        {/* COLUMNA IZQUIERDA: Panel de Mandos */}
        <div className="xl:w-[380px] flex flex-col gap-6 shrink-0">
          
          {/* Tarjeta de Estadísticas y Controles */}
          <div className="bg-slate-900/40 backdrop-blur-xl border border-slate-800/60 shadow-2xl rounded-2xl p-6 flex flex-col gap-5">
            <h2 className="text-base font-bold uppercase tracking-widest text-slate-400 flex items-center gap-2">
              Panel de Control
            </h2>

            {/* Grid de Estadísticas */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-800/50 border border-slate-700/50 p-4 rounded-xl flex flex-col transition-all hover:bg-slate-800/80">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1">Generación</span>
                <span className="text-3xl font-black text-white">{state.iteration}</span>
              </div>
              <div className="bg-slate-800/50 border border-slate-700/50 p-4 rounded-xl flex flex-col transition-all hover:bg-slate-800/80">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1">Distancia Mín.</span>
                <span className="text-2xl font-black text-cyan-400 truncate mt-auto">
                  {state.bestGlobalCost === Infinity ? "..." : state.bestGlobalCost.toFixed(1)}
                </span>
              </div>
            </div>

            {/* Controles de Reproducción */}
            <div className="flex gap-3 mt-1">
              <button
                onClick={() => setIsPlaying(!isPlaying)}
                className={`flex-1 px-4 py-3 rounded-xl font-bold text-sm transition-all duration-300 shadow-lg flex items-center justify-center gap-2 ${
                  isPlaying 
                    ? "bg-red-500/20 text-red-400 border border-red-500/50 hover:bg-red-500/30 hover:shadow-[0_0_15px_rgba(239,68,68,0.2)]" 
                    : "bg-cyan-500 text-slate-950 hover:bg-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.3)] hover:shadow-[0_0_25px_rgba(6,182,212,0.5)] transform hover:-translate-y-0.5"
                }`}
              >
                {isPlaying ? "⏸ Pausar" : "▶ Iniciar"}
              </button>
              <button
                onClick={() => handleReset()}
                className="px-4 py-3 rounded-xl font-bold text-sm bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700 hover:text-white transition-all transform hover:-translate-y-0.5"
                title="Generar nuevas posiciones de nodos aleatorios"
              >
                Reiniciar
              </button>
            </div>

            {/* Controles de Importar/Exportar */}
            <div className="flex gap-3">
              <button
                onClick={handleExport}
                className="flex-1 px-4 py-2 rounded-xl font-bold text-xs bg-slate-800/80 text-slate-400 border border-slate-700/50 hover:bg-slate-700 hover:text-white transition-all transform hover:-translate-y-0.5"
                title="Exportar nodos actuales a JSON"
              >
                Exportar JSON
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 px-4 py-2 rounded-xl font-bold text-xs bg-slate-800/80 text-slate-400 border border-slate-700/50 hover:bg-slate-700 hover:text-white transition-all transform hover:-translate-y-0.5"
                title="Importar nodos desde JSON"
              >
                Importar JSON
              </button>
              <input 
                type="file" 
                accept=".json" 
                ref={fileInputRef} 
                style={{ display: 'none' }} 
                onChange={handleImport} 
              />
            </div>

            {/* Gráfica de Convergencia Miniatura */}
            {state.costHistory && state.costHistory.length > 0 && (
              <div className="mt-2 pt-2">
                <div className="flex justify-between items-center mb-3">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Convergencia</span>
                  <span className={`text-[9px] px-2 py-1 rounded-md font-bold uppercase tracking-wider transition-colors ${
                    state.stagnationCount >= 50 ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 'bg-slate-800 text-slate-400'
                  }`}>
                    {state.stagnationCount >= 50 ? 'Estancado (Auto-Stop)' : `Estancamiento: ${state.stagnationCount} gen`}
                  </span>
                </div>
                <div className="h-20 w-full bg-slate-950/50 border border-slate-800 rounded-xl overflow-hidden relative p-1.5 shadow-inner">
                  <svg width="100%" height="100%" viewBox="0 0 100 40" preserveAspectRatio="none">
                    <polyline
                      fill="none"
                      stroke="#06b6d4" // Cyan
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={state.costHistory.map((h, i) => {
                        const x = (i / Math.max(1, state.costHistory.length - 1)) * 100;
                        const validCosts = state.costHistory.filter(c => c.cost > 0).map(c => c.cost);
                        if (validCosts.length === 0) return `${x},40`;
                        const maxCost = Math.max(...validCosts);
                        const minCost = Math.min(...validCosts);
                        const range = maxCost - minCost || 1;
                        const y = 38 - (((h.cost - minCost) / range) * 32); 
                        return `${x},${Math.max(2, y)}`;
                      }).join(' ')}
                    />
                  </svg>
                  {/* Gradiente sutil bajo la línea (efecto visual aproximado) */}
                  <div className="absolute inset-0 bg-gradient-to-t from-cyan-500/10 to-transparent pointer-events-none mix-blend-screen" />
                </div>
              </div>
            )}
          </div>

          {/* Tarjeta de Sliders de Configuración */}
          <div className="bg-slate-900/40 backdrop-blur-xl border border-slate-800/60 shadow-2xl rounded-2xl p-6 flex flex-col gap-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-base font-bold uppercase tracking-widest text-slate-400">
                Hiperparámetros
              </h2>
              <button 
                onClick={() => setConfig(DEFAULT_CONFIG)}
                className="text-[10px] font-bold text-slate-500 hover:text-white uppercase tracking-wider transition-colors px-2 py-1 bg-slate-800 hover:bg-slate-700 rounded"
              >
                Reset
              </button>
            </div>

            {[
              { 
                id: "antsCount", 
                label: "Hormigas", 
                tooltip: "Define cuántas hormigas virtuales exploran rutas en cada generación. Más hormigas implican mayor exploración del mapa, pero requieren mayor procesamiento.",
                val: config.antsCount, min: 5, max: 80, step: 5 
              },
              { 
                id: "alpha", 
                label: "Feromona (Alpha)", 
                tooltip: "Determina cuánto influye el rastro químico previo (aprendizaje colectivo) en la decisión de la hormiga. Valores altos hacen que sigan ciegamente las rutas más marcadas.",
                val: config.alpha.toFixed(1), min: 0, max: 5, step: 0.1 
              },
              { 
                id: "beta", 
                label: "Visibilidad (Beta)", 
                tooltip: "Controla el comportamiento codicioso. Valores altos hacen que la hormiga prefiera siempre ir a la ciudad más cercana sin importar si hay feromonas en otra dirección.",
                val: config.beta.toFixed(1), min: 0, max: 5, step: 0.1 
              },
              { 
                id: "evaporationRate", 
                label: "Evaporación", 
                tooltip: "Porcentaje del rastro de feromona que desaparece en cada iteración. Una evaporación alta permite olvidar rutas ineficientes rápidamente y evita quedarse estancado.",
                val: `${(config.evaporationRate * 100).toFixed(0)}%`, min: 0.01, max: 0.80, step: 0.01 
              }
            ].map((param) => (
              <div key={param.id} className="flex flex-col gap-2 group">
                <div className="flex justify-between text-sm font-bold text-slate-300">
                  <div className="flex items-center gap-2 relative group/info">
                    <span>{param.label}</span>
                    <svg className="w-4 h-4 text-slate-500 hover:text-cyan-400 cursor-help transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    {/* Tooltip dinámico */}
                    <div className="absolute bottom-full left-0 mb-2 w-56 p-2.5 bg-slate-800 text-slate-200 text-[11px] leading-relaxed font-normal rounded-lg shadow-2xl border border-slate-700 opacity-0 invisible group-hover/info:opacity-100 group-hover/info:visible transition-all z-20 pointer-events-none">
                      {param.tooltip}
                      {/* Triángulo inferior del tooltip */}
                      <div className="absolute top-full left-5 -mt-[1px] border-[5px] border-transparent border-t-slate-800"></div>
                    </div>
                  </div>
                  <span className="text-cyan-400 font-mono text-sm bg-cyan-950/50 border border-cyan-900/50 px-2 py-0.5 rounded-md min-w-[3rem] text-center">
                    {param.val}
                  </span>
                </div>
                <input
                  type="range"
                  min={param.min}
                  max={param.max}
                  step={param.step}
                  value={param.id === 'antsCount' ? config.antsCount : param.id === 'alpha' ? config.alpha : param.id === 'beta' ? config.beta : config.evaporationRate}
                  onChange={(e) => handleConfigChange(param.id as keyof ACOConfig, parseFloat(e.target.value))}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400 hover:accent-cyan-300 transition-all outline-none"
                />
              </div>
            ))}
          </div>
        </div>

        {/* COLUMNA DERECHA: Lienzo SVG y Visualización */}
        <div className="flex-1 flex flex-col bg-slate-900/40 backdrop-blur-xl border border-slate-800/60 shadow-2xl rounded-2xl overflow-hidden p-5">
          <div className="flex justify-between items-center mb-4">
            <span className="text-sm font-bold text-slate-300 uppercase tracking-widest flex items-center gap-2">
              <span>📍</span> Red Logística
            </span>
            <div className="flex gap-4 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm bg-[#ff5e3a] shadow-[0_0_5px_#ff5e3a]"></span> Depósito
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-purple-500 shadow-[0_0_5px_#a855f7]"></span> Feromonas
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-4 bg-cyan-400 rounded-sm shadow-[0_0_5px_#06b6d4]"></span> Ruta Óptima
              </span>
            </div>
          </div>

          {/* Contenedor del Lienzo SVG */}
          <div 
            className="flex-1 min-h-[500px] border border-slate-800/80 rounded-xl overflow-hidden bg-[#020617] relative flex items-center justify-center shadow-inner"
          >
            {/* Rejilla de fondo estilo Sci-Fi */}
            <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)', backgroundSize: '40px 40px' }} />

            <svg 
              width="100%" 
              height="100%" 
              viewBox={`0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`}
              className="select-none z-10 overflow-visible"
            >
              {/* Filtros SVG para brillos Neón */}
              <defs>
                <filter id="neonPheromone" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                <filter id="neonRoute" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur stdDeviation="2.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                <filter id="neonDepot" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* 1. DIBUJAR RASTROS DE FEROMONAS */}
              {isEvolved && state.pheromoneMatrix.flatMap((row, i) =>
                row.slice(i + 1).map((pherVal, jOffset) => {
                  const j = i + 1 + jOffset;
                  const nodeA = state.nodes[i];
                  const nodeB = state.nodes[j];

                  const ratio = pherVal / maxPheromone;
                  const opacity = Math.min(0.8, Math.pow(ratio, 2));
                  const strokeWidth = 1 + Math.pow(ratio, 1.5) * 4;

                  if (opacity < 0.05) return null;

                  return (
                    <line
                      key={`pher-${i}-${j}`}
                      x1={nodeA.x}
                      y1={nodeA.y}
                      x2={nodeB.x}
                      y2={nodeB.y}
                      stroke="#a855f7" // Purple neon
                      strokeWidth={strokeWidth}
                      strokeOpacity={opacity}
                      strokeLinecap="round"
                      className="transition-all duration-300"
                      filter="url(#neonPheromone)"
                    />
                  );
                })
              )}

              {/* 2. DIBUJAR LA MEJOR RUTA GLOBAL */}
              {bestRoutePoints && (
                <polyline
                  points={bestRoutePoints}
                  fill="none"
                  stroke="#06b6d4" // Cyan neon
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="opacity-90 transition-all duration-300"
                  filter="url(#neonRoute)"
                />
              )}

              {/* 3. DIBUJAR LOS NODOS */}
              {state.nodes.map((node, i) => {
                const isDepot = i === 0;

                return (
                  <g key={node.id} className="cursor-pointer group">
                    {isDepot ? (
                      // DEPÓSITO CENTRAL
                      <>
                        {/* Anillo de pulso exterior animado */}
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r="16"
                          fill="none"
                          stroke="#ff5e3a"
                          strokeWidth="2"
                          className="animate-ping opacity-60"
                          style={{ transformOrigin: `${node.x}px ${node.y}px` }}
                        />
                        {/* Rectángulo redondeado principal del depósito con brillo */}
                        <rect
                          x={node.x - 10}
                          y={node.y - 10}
                          width="20"
                          height="20"
                          rx="4"
                          fill="#1e293b"
                          stroke="#ff5e3a"
                          strokeWidth="3"
                          filter="url(#neonDepot)"
                          className="transition-transform duration-200 group-hover:scale-110"
                          style={{ transformOrigin: `${node.x}px ${node.y}px` }}
                        />
                        {/* Pequeño indicador interno */}
                        <circle cx={node.x} cy={node.y} r="3" fill="#ff5e3a" />
                      </>
                    ) : (
                      // NODOS REGULARES
                      <>
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r="14"
                          fill="transparent"
                          className="group-hover:fill-cyan-500/10 transition-all duration-200"
                        />
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r="6"
                          fill="#0f172a"
                          stroke="#64748b"
                          strokeWidth="2.5"
                          className="transition-all duration-200 group-hover:scale-125 group-hover:stroke-cyan-400"
                          style={{ transformOrigin: `${node.x}px ${node.y}px` }}
                        />
                      </>
                    )}

                    {/* Texto o Etiqueta del Nodo */}
                    <text
                      x={node.x + (isDepot ? 15 : 12)}
                      y={node.y + 4}
                      fontSize={isDepot ? "10" : "10"}
                      fontWeight="bold"
                      fill={isDepot ? "#ff5e3a" : "#94a3b8"}
                      className="select-none font-mono tracking-wider opacity-80 group-hover:opacity-100 group-hover:fill-cyan-300 transition-colors"
                    >
                      {isDepot ? "HUB-0" : `N${i}`}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}