import type { BaseResource, Resource } from '@dimat/engine';

/**
 * Resource pictograms (24×24 viewBox) shared by the HUD, the trade dialog, harbors on the game board,
 * the lobby map preview and the map editor, so every place shows the same symbol for a resource.
 */
export const RESOURCE_SVG:Record<Resource,string>={
  lumber:'<path d="M12 2.5 5.5 12H9l-3.5 5.5h13L15 12h3.5z"/><rect x="11" y="17" width="2" height="4.5" rx=".6"/>',
  brick:'<rect x="2.5" y="5" width="9" height="5" rx="1"/><rect x="12.5" y="5" width="9" height="5" rx="1"/><rect x="2.5" y="11.5" width="4.5" height="5" rx="1"/><rect x="8" y="11.5" width="8" height="5" rx="1"/><rect x="17" y="11.5" width="4.5" height="5" rx="1"/>',
  wool:'<circle cx="8" cy="12" r="4"/><circle cx="13" cy="9" r="4.5"/><circle cx="17" cy="13" r="3.6"/><rect x="6.5" y="12" width="12" height="5" rx="2.5"/>',
  grain:'<path d="M12 21V10" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/><ellipse cx="9" cy="10" rx="2" ry="3.2" transform="rotate(-28 9 10)"/><ellipse cx="15" cy="10" rx="2" ry="3.2" transform="rotate(28 15 10)"/><ellipse cx="9.3" cy="15.5" rx="2" ry="3.2" transform="rotate(-28 9.3 15.5)"/><ellipse cx="14.7" cy="15.5" rx="2" ry="3.2" transform="rotate(28 14.7 15.5)"/><ellipse cx="12" cy="5.5" rx="1.9" ry="3.2"/>',
  ore:'<path d="M12 2.5 20.5 9 17.5 20h-11L3.5 9z"/>'
};

const SVG_NS = 'http://www.w3.org/2000/svg';
const isBaseResource = (kind: string): kind is BaseResource => Object.prototype.hasOwnProperty.call(RESOURCE_LABELS, kind);

export const RESOURCE_LABELS: Record<BaseResource, string> = { brick: 'baksteen', lumber: 'hout', wool: 'wol', grain: 'graan', ore: 'erts' };

/**
 * A harbor badge for an SVG board: a round shield with the resource pictogram and its ratio, or
 * "3:1 / alles" for a generic harbor. `radius` is in board units. The circle keeps `circleClass`
 * so existing styles and tests that target the marker keep working.
 */
export function createHarborBadge(cx: number, cy: number, radius: number, kind: string, ratio: number, circleClass: string, labelClass: string): SVGGElement {
  const group = document.createElementNS(SVG_NS, 'g');
  const resource = isBaseResource(kind) ? kind : null;
  group.setAttribute('class', `harbor-badge ${resource ? `res-${resource} harbor-specific` : 'harbor-generic'}`);
  const circle = document.createElementNS(SVG_NS, 'circle');
  circle.setAttribute('cx', String(cx)); circle.setAttribute('cy', String(cy)); circle.setAttribute('r', String(radius));
  circle.setAttribute('class', circleClass);
  group.append(circle);
  const text = (content: string, y: number, size: number, extra: string) => {
    const label = document.createElementNS(SVG_NS, 'text');
    label.setAttribute('x', String(cx)); label.setAttribute('y', String(y)); label.setAttribute('text-anchor', 'middle');
    label.setAttribute('class', `${labelClass} ${extra}`); label.setAttribute('style', `font-size:${size.toFixed(3)}px`);
    label.textContent = content; group.append(label); return label;
  };
  if (resource) {
    const size = radius * 1.05;
    const icon = document.createElementNS(SVG_NS, 'svg');
    icon.setAttribute('x', String(cx - size / 2)); icon.setAttribute('y', String(cy - radius * 0.78));
    icon.setAttribute('width', String(size)); icon.setAttribute('height', String(size)); icon.setAttribute('viewBox', '0 0 24 24');
    icon.setAttribute('class', 'harbor-icon'); icon.setAttribute('aria-hidden', 'true');
    icon.innerHTML = RESOURCE_SVG[resource];
    group.append(icon);
    text(`${ratio}:1`, cy + radius * 0.68, radius * 0.42, 'harbor-ratio');
    const title = document.createElementNS(SVG_NS, 'title'); title.textContent = `Haven ${ratio}:1 voor ${RESOURCE_LABELS[resource]}`; group.append(title);
  } else {
    text(`${ratio}:1`, cy + radius * 0.12, radius * 0.56, 'harbor-ratio');
    text('alles', cy + radius * 0.58, radius * 0.3, 'harbor-any');
    const title = document.createElementNS(SVG_NS, 'title'); title.textContent = `Haven ${ratio}:1 voor elke grondstof`; group.append(title);
  }
  return group;
}
