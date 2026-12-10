import type { Diagram } from "@docframes/diagram/schema"
import type { Flow } from "./schema"

/**
 * The same diagram, told with everyday things: "Driver" becomes "Chief accountant".
 * Geometry is unchanged, and the technical name stays visible as the second line.
 */
export function everydayDiagram(diagram: Diagram, everyday: NonNullable<Flow["everyday"]>): Diagram {
  const { labels, icons } = everyday
  return {
    ...diagram,
    nodes: diagram.nodes.map((node) => {
      const label = labels[node.id]
      return {
        ...node,
        label: label ?? node.label,
        sublabel: label ? node.label : node.sublabel,
        icon: icons?.[node.id] ?? node.icon,
        drilldown: undefined,
      }
    }),
    groups: diagram.groups.map((group) => ({ ...group, label: labels[group.id] ?? group.label })),
    edges: diagram.edges.map((edge) => ({ ...edge, label: labels[edge.id ?? `${edge.from}->${edge.to}`] })),
  }
}
