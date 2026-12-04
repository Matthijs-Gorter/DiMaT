import type { BaseResource, Resource } from '@dimat/engine';

/**
 * Resource pictograms (24×24 viewBox). Rendering contract (see game-ui.css): every shape is filled with
 * currentColor without a stroke, except `.ri-line` elements, which are stroked lines with their own width.
 * Interior details are cut-outs (fill-rule evenodd) or gaps, so they work as one-colour silhouettes.
 * Shared by the HUD, the trade dialog, harbors on the game board, the lobby map preview and the map
 * editor, so every place shows the same symbol for a resource.
 */
export const RESOURCE_SVG:Record<Resource,string>={
  lumber:'<path d="M12 1.5 16.9 8.3Q14.2 7.3 12 7.7 9.8 7.3 7.1 8.3zM12 5.6 18.8 13.2Q15.2 12.1 12 12.5 8.8 12.1 5.2 13.2zM12 9.8 21 18.4Q16.4 17.1 12 17.5 7.6 17.1 3 18.4z"/><rect x="10.6" y="17" width="2.8" height="5" rx=".5"/>',
  brick:'<rect x="2.5" y="5" width="9" height="5" rx="1"/><rect x="12.5" y="5" width="9" height="5" rx="1"/><rect x="2.5" y="11.5" width="4.5" height="5" rx="1"/><rect x="8" y="11.5" width="8" height="5" rx="1"/><rect x="17" y="11.5" width="4.5" height="5" rx="1"/>',
  wool:'<path fill-rule="evenodd" d="M11 3a8.5 8.5 0 1 0 .01 0zM17.23 7.84A7.38 7.38 0 0 1 14.66 5.27L15.65 4.68A6.22 6.22 0 0 0 17.82 6.85zM18.03 11.02A9.97 9.97 0 0 1 11.48 4.47L12.57 4.12A8.83 8.83 0 0 0 18.38 9.93zM17.87 13.68A12.57 12.57 0 0 1 8.82 4.63L9.93 4.34A11.43 11.43 0 0 0 18.16 12.57zM16.88 16.11A15.17 15.17 0 0 1 6.39 5.62L7.5 5.31A14.03 14.03 0 0 0 17.19 15z"/><path class="ri-line" stroke-width="1.6" stroke-linecap="round" d="M17.2 17.4c1.3 1.7 2.7 2.6 4.8 2.3"/>',
  grain:'<path class="ri-line" stroke-width="1.6" stroke-linecap="round" d="M12 21V10"/><ellipse cx="9" cy="10" rx="2" ry="3.2" transform="rotate(-28 9 10)"/><ellipse cx="15" cy="10" rx="2" ry="3.2" transform="rotate(28 15 10)"/><ellipse cx="9.3" cy="15.5" rx="2" ry="3.2" transform="rotate(-28 9.3 15.5)"/><ellipse cx="14.7" cy="15.5" rx="2" ry="3.2" transform="rotate(28 14.7 15.5)"/><ellipse cx="12" cy="5.5" rx="1.9" ry="3.2"/>',
  ore:'<path d="M2.5 21 16 21 14.4 14.3H4.6z"/><path d="M5.1 13.3H14.7L18.8 9.2H9.4z"/><path d="M17 20.6 21.5 16.3 19.8 10 15.5 14.1z"/>'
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
