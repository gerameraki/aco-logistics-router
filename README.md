# ACO Logistics Router

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![React](https://img.shields.io/badge/React-19.0-blue)
![Next.js](https://img.shields.io/badge/Next.js-16.2-black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)

Un simulador web avanzado del algoritmo de **Optimización por Colonia de Hormigas (ACO)** aplicado al Problema del Agente Viajero (TSP) y al enrutamiento de vehículos logísticos.

Este proyecto permite visualizar en tiempo real cómo un enjambre de agentes ("hormigas") interactúa mediante feromonas artificiales para encontrar iterativamente la ruta más corta que conecte una serie de puntos o nodos (ciudades/entregas), volviendo finalmente al punto de partida (depósito).

---

## 🏗 Arquitectura

El proyecto está construido utilizando un stack moderno basado en **React** y **Next.js**:

- **Frontend / UI:** React 19 con Next.js 16 (App Router).
- **Estilos:** TailwindCSS v4 para un diseño responsivo, estético y con soporte para modo oscuro / tema "Sci-Fi".
- **Gráficos:** SVG renderizado reactivamente para mostrar la red logística, el mapa de feromonas y el depósito central en tiempo real.
- **Motor Lógico (ACO Engine):** Implementación pura en TypeScript separada de la capa de vista, lo que permite un renderizado inmutable y predecible.

---

## 🔄 Diagrama de Flujo del Algoritmo

El algoritmo evoluciona generación tras generación. Aquí se detalla el ciclo de vida de una iteración:

```mermaid
graph TD
    A[Inicio: Definir Nodos y Matriz de Costos] --> B
    B[Generación N] --> C[Crear N Hormigas]
    C --> D[Hormiga K: Comienza en el Depósito]
    D --> E{¿Quedan nodos sin visitar?}
    E -- Sí --> F[Calcular Probabilidad de transición]
    F --> G[Selección por Ruleta del próximo nodo]
    G --> H[Mover hormiga y actualizar costo]
    H --> E
    E -- No --> I[Cerrar ciclo: Volver al depósito]
    I --> J{¿Faltan hormigas por simular?}
    J -- Sí --> D
    J -- No --> K[Evaporar feromonas en todas las aristas]
    K --> L[Depositar nuevas feromonas basado en la calidad de rutas]
    L --> M[Actualizar mejor ruta global]
    M --> N{¿Condición de parada / Estancamiento?}
    N -- No --> B
    N -- Sí --> O[Fin: Mejor ruta encontrada]
```

---

## 🧮 Explicación Matemática (El Motor ACO)

El motor principal (`src/lib/aco/engine.ts`) basa sus decisiones en dos factores fundamentales: el rastro químico (feromona) y la visibilidad local (heurística).

### 1. Probabilidad de Transición
La probabilidad $p_{ij}^k$ de que la hormiga $k$ se mueva del nodo $i$ al nodo $j$ está dada por la ecuación de transición de estado de *Ant System*:

$$ p_{ij}^k = \frac{[\tau_{ij}]^\alpha \cdot [\eta_{ij}]^\beta}{\sum_{l \in N_i^k} [\tau_{il}]^\alpha \cdot [\eta_{il}]^\beta} $$

Donde:
- $\tau_{ij}$: Nivel de feromona actual en la arista de $i$ a $j$.
- $\eta_{ij}$: Visibilidad o información heurística, definida como el inverso de la distancia euclidiana ($1 / d_{ij}$).
- $\alpha$: Peso dado a la feromona (influencia de la experiencia colectiva).
- $\beta$: Peso dado a la heurística (influencia de la distancia local, el algoritmo es más 'codicioso' a mayor $\beta$).
- $N_i^k$: Conjunto de nodos que la hormiga $k$ aún no ha visitado.

### 2. Evaporación de Feromonas
Al final de cada iteración, una porción de las feromonas desaparece. Esto evita que el algoritmo converja prematuramente hacia soluciones subóptimas:

$$ \tau_{ij} = (1 - \rho) \cdot \tau_{ij} $$

Donde $\rho$ (Evaporation Rate) es el coeficiente de evaporación (e.g., $0.15$).

### 3. Depósito de Feromonas
Después de la evaporación, las hormigas depositan feromonas en los caminos que recorrieron. Las rutas más cortas reciben más feromonas:

$$ \Delta\tau_{ij}^k = \frac{Q}{L_k} $$

Donde:
- $Q$: Constante de depósito.
- $L_k$: Costo total (distancia total) de la ruta construida por la hormiga $k$.

Las aristas actualizan su valor total de feromonas sumando el depósito de todas las hormigas que pasaron por ella.

---

## 🌍 Aplicaciones en el Mundo Real

El algoritmo ACO no es solo una curiosidad biológica; tiene profundas aplicaciones en la industria logística y tecnológica:

1. **Routing Logístico (VRP):** Planificación de entregas de flotas de camiones (FedEx, Amazon, UPS) optimizando el combustible y el tiempo.
2. **Fabricación (Scheduling):** Secuenciación de tareas en líneas de ensamblaje para minimizar tiempos muertos.
3. **Redes de Telecomunicaciones:** Enrutamiento dinámico de paquetes de datos en redes saturadas; las hormigas artificiales pueden adaptarse a caídas de servidores.
4. **Bioinformática:** Plegamiento de proteínas y secuenciación de ADN.

---

## 🚀 Instalación y Ejecución Local

Sigue estos pasos para correr el simulador en tu máquina local:

### Prerrequisitos
- [Node.js](https://nodejs.org/en/) (Versión 20 o superior recomendada)
- Un gestor de paquetes (`npm`, `yarn` o `pnpm`)

### Pasos

1. **Clonar el repositorio:**
   ```bash
   git clone <url-del-repositorio>
   cd aco-logistics-router
   ```

2. **Instalar dependencias:**
   ```bash
   npm install
   ```

3. **Ejecutar el servidor de desarrollo:**
   ```bash
   npm run dev
   ```

4. **Visualizar:**
   Abre tu navegador y navega a [http://localhost:3000](http://localhost:3000). Podrás interactuar con los hiperparámetros (Hormigas, Alpha, Beta, Evaporación) y ver cómo evoluciona la colonia en tiempo real. 

### Exportar / Importar Escenarios
Puedes exportar un escenario generado (la distribución espacial de los nodos) como un archivo JSON y luego importarlo para evaluar cómo el algoritmo se comporta con la misma distribución geográfica usando diferentes configuraciones de hiperparámetros.
