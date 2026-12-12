import type { EditorNode } from './state'

/** Build a Godot-style path from the scene root, e.g. `World/TrailMover`. */
export function pathOfNode(
  node: EditorNode,
  nodes: Map<string, EditorNode>,
  rootId: string,
): string {
  const parts: string[] = []
  let current: EditorNode | undefined = node
  while (current && current.id !== rootId) {
    parts.unshift(current.name)
    current = current.parentId ? nodes.get(current.parentId) : undefined
  }
  const root = nodes.get(rootId)
  if (root) parts.unshift(root.name)
  return parts.join('/')
}

/** Resolve `World/Child` to an EditorNode. */
export function resolveNodePath(
  path: string,
  nodes: Map<string, EditorNode>,
  rootId: string,
): EditorNode | null {
  const trimmed = path.trim()
  if (!trimmed) return null
  const parts = trimmed.split('/').filter(Boolean)
  if (parts.length === 0) return null
  const root = nodes.get(rootId)
  if (!root) return null
  if (parts[0] !== root.name) return null
  let current: EditorNode = root
  for (let i = 1; i < parts.length; i++) {
    const name = parts[i]!
    const child = current.childIds
      .map((id) => nodes.get(id))
      .find((node) => node?.name === name)
    if (!child) return null
    current = child
  }
  return current
}

/** Flat list of node paths for a picker (root + descendants). */
export function listNodePaths(
  nodes: Map<string, EditorNode>,
  rootId: string,
): { path: string; id: string; kind: string }[] {
  const root = nodes.get(rootId)
  if (!root) return []
  const out: { path: string; id: string; kind: string }[] = []
  const walk = (node: EditorNode) => {
    out.push({ path: pathOfNode(node, nodes, rootId), id: node.id, kind: node.kind })
    for (const childId of node.childIds) {
      const child = nodes.get(childId)
      if (child) walk(child)
    }
  }
  walk(root)
  return out
}
