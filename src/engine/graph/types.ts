/**
 * Core graph data types used by every algorithm in the engine.
 *
 * A graph G = (V, E) is a set of vertices V and a set of edges E.
 * We store edges with their own `id` so that the engine supports
 * multigraphs (several edges between the same two vertices). This matters for
 * puzzles like the Seven Bridges of Königsberg, where two land masses are
 * joined by two different bridges.
 *
 * The engine is purely logical: it never looks at screen positions.
 */

export type NodeId = string;
export type EdgeId = string;

export interface GraphNode {
  id: NodeId;
  label?: string;
}

export interface GraphEdge {
  id: EdgeId;
  from: NodeId;
  to: NodeId;
  /** Optional weight (distance, time, cost or capacity). Missing weight = 1. */
  weight?: number;
}

export interface Graph<N extends GraphNode = GraphNode, E extends GraphEdge = GraphEdge> {
  nodes: N[];
  edges: E[];
  /** When true, an edge goes only from `from` to `to` (an arrow). */
  directed: boolean;
}

/** One entry in an adjacency list: the neighbour plus the edge used to reach it. */
export interface Adjacency {
  node: NodeId;
  edgeId: EdgeId;
  weight: number;
}
