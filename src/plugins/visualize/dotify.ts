import {State} from "../../core.types";
import {DotConfig, DotEdge} from "./visualize.types";

// Escape backslashes and double quotes so a state/transition name cannot
// close the DOT string and inject attributes (e.g. URL=..., which Graphviz turns into links)
function quote(name: string): string {
  return "\"" + String(name).replace(/\\/g, "\\\\").replace(/"/g, "\\\"") + "\""
}

function getState(state: State): string {
  return "  " + quote(state) + ";"
}

function getEdgeAttrs(edge: DotEdge): string {
  const output: string[] = [];

  Object.keys(edge).sort().forEach((key) => {
    if (key !== 'from' && key !== 'to') {
      output.push(key + "=" + quote(edge[key]))
    }
  });

  return output.length > 0 ? " [ " + output.join(" ; ") + " ]" : "";
}

function getEdge(edge: DotEdge): string {
  return "  " + quote(edge.from) + " -> " + quote(String(edge.to)) + getEdgeAttrs(edge) + ";"
}

export default function dotify(dotcfg?: DotConfig): string {

  dotcfg = dotcfg || {};

  const name        = dotcfg.name || 'fsm',
    states      = dotcfg.states || [],
    transitions = dotcfg.transitions || [],
    rankdir     = dotcfg.rankdir,
    output: string[]      = [];

  output.push("digraph " + quote(name) + " {")

  if (rankdir)
    output.push("  rankdir=" + rankdir + ";")

  states.forEach((state) => output.push(getState(state)));
  transitions.forEach((transition) => output.push(getEdge(transition)));

  output.push("}")

  return output.join("\n")
}
