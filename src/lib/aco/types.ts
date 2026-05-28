export interface Point {
    id: number;
    x: number;
    y: number;
}

export interface ACOConfig {
    antsCount: number;
    alpha: number;             // Peso del rastro de feromona
    beta: number;              // Peso de la visibilidad (heurística)
    evaporationRate: number;   // Tasa de evaporación (0 - 1)
    q: number;                 // Constante de depósito de feromona
    initialPheromone: number;  // Feromona inicial en las aristas
}

export interface AntColonyState {
    nodes: Point[];
    costMatrix: number[][];
    pheromoneMatrix: number[][];
    bestGlobalRoute: number[];
    bestGlobalCost: number;
    iteration: number;
    costHistory: { iteration: number, cost: number }[];
    stagnationCount: number;
}