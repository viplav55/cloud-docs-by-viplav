import { FileSystemItemWithChildren } from "./features/fileSystemSlice";

export class TreeUtils {
  /**
   * Depth-First Search (DFS)
   * Visits nodes by exploring as far as possible along each branch before backtracking.
   * Useful for searching deep structures or path finding.
   */
  static dfs<T extends FileSystemItemWithChildren>(
    nodes: T[],
    callback: (node: T, depth: number, parent: T | null) => boolean | void
  ): T | null {
    for (const node of nodes) {
      if (this.dfsRecursive(node, callback, 0, null)) {
        return node;
      }
    }
    return null;
  }

  private static dfsRecursive<T extends FileSystemItemWithChildren>(
    node: T,
    callback: (node: T, depth: number, parent: T | null) => boolean | void,
    depth: number,
    parent: T | null
  ): boolean {
    const result = callback(node, depth, parent);
    if (result === true) return true; // Stop traversal if callback returns true

    if (node.children) {
      for (const child of node.children) {
        if (this.dfsRecursive(child as T, callback, depth + 1, node)) {
          return true;
        }
      }
    }
    return false;
  }

  /**
   * Breadth-First Search (BFS)
   * Visits all neighbor nodes at the present depth prior to moving on to the nodes at the next depth level.
   * Useful for finding the shortest path or nodes closest to the root.
   */
  static bfs<T extends FileSystemItemWithChildren>(
    nodes: T[],
    callback: (node: T, depth: number) => boolean | void
  ): T | null {
    const queue: { node: T; depth: number }[] = nodes.map((n) => ({
      node: n,
      depth: 0,
    }));

    while (queue.length > 0) {
      const { node, depth } = queue.shift()!;
      if (callback(node, depth) === true) {
        return node;
      }
      if (node.children) {
        for (const child of node.children) {
          queue.push({ node: child as T, depth: depth + 1 });
        }
      }
    }
    return null;
  }

  /**
   * Find a node by ID using DFS
   */
  static findNode<T extends FileSystemItemWithChildren>(
    nodes: T[],
    id: string
  ): T | undefined {
    let foundNode: T | undefined;
    this.dfs(nodes, (node) => {
      if (node.id === id) {
        foundNode = node;
        return true;
      }
    });
    return foundNode;
  }

  /**
   * Search for nodes matching a predicate using BFS
   */
  static search<T extends FileSystemItemWithChildren>(
    nodes: T[],
    predicate: (node: T) => boolean
  ): T[] {
    const results: T[] = [];
    this.bfs(nodes, (node) => {
      if (predicate(node)) {
        results.push(node);
      }
    });
    return results;
  }

  /**
   * Check if a move operation is valid.
   * Invalid if:
   * 1. Moving a node into itself.
   * 2. Moving a node into one of its descendants (Cycle detection).
   */
  static isValidMove<T extends FileSystemItemWithChildren>(
    nodes: T[],
    sourceId: string,
    targetId: string | null
  ): boolean {
    if (sourceId === targetId) return false;
    if (targetId === null) return true; // Moving to root is always valid unless source is already root (not checked here but harmless)

    const sourceNode = this.findNode(nodes, sourceId);
    if (!sourceNode) return false; // Source doesn't exist

    // Check if target is a descendant of source
    let isDescendant = false;
    if (sourceNode.children) {
      this.dfs(sourceNode.children as T[], (child) => {
        if (child.id === targetId) {
          isDescendant = true;
          return true;
        }
      });
    }

    return !isDescendant;
  }

  /**
   * Get the full path of a node (Breadcrumb)
   */
  static getPath<T extends FileSystemItemWithChildren>(
    nodes: T[],
    targetId: string
  ): T[] {
    const path: T[] = [];

    // Helper to find path
    const findPathRecursive = (currentNodes: T[]): boolean => {
      for (const node of currentNodes) {
        path.push(node);
        if (node.id === targetId) return true;
        if (node.children && findPathRecursive(node.children as T[]))
          return true;
        path.pop();
      }
      return false;
    };

    findPathRecursive(nodes);
    return path;
  }
}
