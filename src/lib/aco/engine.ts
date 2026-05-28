import { Point, ACOConfig, AntColonyState } from './types';

// --- 1. UTILIDADES DEL GRAFO ---

// Calcula la distancia euclidiana entre dos puntos en la pantalla
export const calculateDistance = (p1: Point, p2: Point): number => {
    return Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2));
};

// --- 2. INICIALIZACIÓN ---

export const initializeACO = (numNodes: number, width: number, height: number, config: ACOConfig, initialNodes?: Point[]): AntColonyState => {
    let nodes: Point[];
    
    if (initialNodes && initialNodes.length > 0) {
        nodes = initialNodes;
        numNodes = nodes.length;
    } else {
        nodes = Array.from({ length: numNodes }, (_, i) => ({
            id: i,
            x: Math.random() * (width - 100) + 50, // Margen de 50px
            y: Math.random() * (height - 100) + 50,
        }));
    }

    const costMatrix: number[][] = Array(numNodes).fill(0).map(() => Array(numNodes).fill(0));
    const pheromoneMatrix: number[][] = Array(numNodes).fill(0).map(() => Array(numNodes).fill(config.initialPheromone));

    // Llenar matriz de costos (distancias)
    for (let i = 0; i < numNodes; i++) {
        for (let j = 0; j < numNodes; j++) {
            if (i !== j) {
                costMatrix[i][j] = calculateDistance(nodes[i], nodes[j]);
            }
        }
    }

    return {
        nodes,
        costMatrix,
        pheromoneMatrix,
        bestGlobalRoute: [],
        bestGlobalCost: Infinity,
        iteration: 0,
        costHistory: [],
        stagnationCount: 0,
    };
};

// --- 3. LÓGICA DE EVOLUCIÓN (UNA GENERACIÓN) ---

export const runNextIteration = (state: AntColonyState, config: ACOConfig): AntColonyState => {
    const { nodes, costMatrix, pheromoneMatrix, bestGlobalRoute, bestGlobalCost, iteration } = state;
    const numNodes = nodes.length;

    let currentBestCost = bestGlobalCost;
    let currentBestRoute = [...bestGlobalRoute];

    // Clonar matriz de feromonas para no mutar el estado original (React-friendly)
    const nextPheromones = pheromoneMatrix.map(row => [...row]);
    const antsRoutes: { route: number[], cost: number }[] = [];

    // 1. Las hormigas construyen sus rutas
    for (let ant = 0; ant < config.antsCount; ant++) {
        const route: number[] = [0]; // Empiezan siempre en el depósito (Nodo 0)
        const visited = new Set<number>(route);
        let totalCost = 0;

        while (route.length < numNodes) {
            const current = route[route.length - 1];
            const probabilities: number[] = [];
            let probSum = 0;

            // Calcular probabilidades para nodos no visitados
            for (let next = 0; next < numNodes; next++) {
                if (!visited.has(next)) {
                    const tau = Math.pow(nextPheromones[current][next], config.alpha);
                    const eta = Math.pow(1 / costMatrix[current][next], config.beta);
                    const prob = tau * eta;
                    probabilities[next] = prob;
                    probSum += prob;
                } else {
                    probabilities[next] = 0;
                }
            }

            // Selección por Ruleta
            const rand = Math.random() * probSum;
            let cumulative = 0;
            let nextNode = -1;

            for (let next = 0; next < numNodes; next++) {
                if (!visited.has(next)) {
                    cumulative += probabilities[next];
                    if (rand <= cumulative) {
                        nextNode = next;
                        break;
                    }
                }
            }

            // Backup por si hay errores de redondeo
            if (nextNode === -1) {
                nextNode = probabilities.findIndex(p => p > 0);
            }

            route.push(nextNode);
            visited.add(nextNode);
            totalCost += costMatrix[current][nextNode];
        }

        // Cerrar el ciclo (volver al inicio)
        totalCost += costMatrix[route[route.length - 1]][route[0]];
        route.push(route[0]);
        antsRoutes.push({ route, cost: totalCost });

        // Actualizar mejor ruta global
        if (totalCost < currentBestCost) {
            currentBestCost = totalCost;
            currentBestRoute = [...route];
        }
    }

    // 2. Evaporación de Feromonas
    for (let i = 0; i < numNodes; i++) {
        for (let j = 0; j < numNodes; j++) {
            nextPheromones[i][j] *= (1 - config.evaporationRate);
        }
    }

    // 3. Depósito de Feromonas (Solo las hormigas exitosas)
    for (const ant of antsRoutes) {
        const deposit = config.q / ant.cost;
        for (let i = 0; i < ant.route.length - 1; i++) {
            const from = ant.route[i];
            const to = ant.route[i + 1];
            nextPheromones[from][to] += deposit;
            nextPheromones[to][from] += deposit; // Grafo bidireccional
        }
    }

    // Calcular estancamiento e historial
    let newStagnationCount = state.stagnationCount + 1;
    if (currentBestCost < state.bestGlobalCost) {
        newStagnationCount = 0; // Se encontró una mejor ruta, reiniciar contador
    }

    // Guardar el costo actual en el historial (omitimos Infinity para que la gráfica no se rompa)
    const displayCost = currentBestCost === Infinity ? 0 : currentBestCost;
    const newCostHistory = [...state.costHistory, { iteration: iteration + 1, cost: displayCost }];

    // Retornar el nuevo estado inmutable
    return {
        nodes,
        costMatrix,
        pheromoneMatrix: nextPheromones,
        bestGlobalRoute: currentBestRoute,
        bestGlobalCost: currentBestCost,
        iteration: iteration + 1,
        costHistory: newCostHistory,
        stagnationCount: newStagnationCount,
    };
};