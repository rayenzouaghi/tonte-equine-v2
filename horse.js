/* side-view horse, facing left, viewBox 0 0 390 300 */
const H_BODY="M100 37L99 14C108 20 113 29 114 39C137 48 160 70 179 92C188 101 198 103 212 105C230 109 248 101 268 95C294 88 318 97 329 113C340 130 339 152 331 169C325 182 327 190 335 204C339 213 333 221 331 232L329 261C333 267 331 272 327 275L331 289L307 289L312 274C314 269 315 265 316 259L315 229C313 219 307 212 302 201C296 189 285 182 271 176C248 187 216 191 190 182C183 194 179 204 178 214L176 229C179 235 176 240 173 244L172 263C176 268 175 272 171 275L174 289L150 289L156 274C158 269 160 266 161 262L161 243C157 239 156 232 159 226L157 201C153 188 145 181 139 167C131 154 133 143 127 131C117 112 105 96 93 89C85 93 75 96 63 101C52 108 44 118 34 117C23 118 19 108 24 99C35 84 53 70 69 52C78 42 89 35 100 37Z";
const H_FAR="M186 170L204 182C204 200 206 214 204 228C208 236 204 241 202 245L206 264L212 275L214 287L192 287L196 274L191 263L188 244C184 238 184 232 187 226L182 195ZM272 165L296 178C296 190 291 200 292 210C296 218 290 224 290 232L292 263L298 275L300 287L278 287L282 274L277 262L274 232C268 224 268 214 272 208C270 196 262 188 256 178Z";
const H_TAIL="M322 106C350 108 365 134 366 168C367 198 378 226 368 256C356 246 351 230 347 212C340 188 346 158 331 134C327 124 323 115 322 106Z";
const H_MANE="M110 36C136 44 163 68 184 95C174 94 171 101 164 90C161 95 154 90 151 80C146 84 140 76 138 68C132 71 128 62 125 56C119 58 115 50 110 36Z";

/* Selectable anatomical clipping zones (clipped to H_BODY) */
const PART_SHAPES={
  head:     '<path class="cl" d="M10 10H118L102 96L10 128Z"/>',
  neck:     '<path class="cl" d="M98 32L185 88L142 152L88 94Z"/>',
  shoulder: '<path class="cl" d="M138 86L195 92L192 185L130 175Z"/>',
  body:     '<path class="cl" d="M188 88H275V188H188Z"/>',
  hind:     '<path class="cl" d="M270 84H350V188H270Z"/>',
  legs:     '<path class="cl" d="M135 178H345V300H135Z"/>'
};

let _uid=0;
function horseSVG(o={}){
  const id='hc'+(++_uid), coat=o.coat||'var(--hide)';
  const parts=Array.isArray(o.parts)?o.parts:[];
  const zoneShapes=parts.map(p=>PART_SHAPES[p]||'').join('');
  return `<svg class="horse" viewBox="0 0 390 300" aria-hidden="true" style="--c:${coat}">
  <defs><clipPath id="${id}"><path d="${H_BODY}"/></clipPath></defs>
  <path class="far" d="${H_FAR}"/>
  <path class="${o.mane?'hl':'hair'}" d="${H_TAIL}"/>
  <path class="co" d="${H_BODY}"/>
  <g clip-path="url(#${id})">${zoneShapes}</g>
  ${o.sketch?`<image href="${o.sketch}" x="0" y="0" width="390" height="300" clip-path="url(#${id})" preserveAspectRatio="none"/>`:''}
  <path class="${o.mane?'hl':'hair'}" d="${H_MANE}"/>
  <path class="line" d="${H_BODY}"/>
  <circle class="eye" cx="73" cy="62" r="3.6"/><ellipse class="eye" cx="33" cy="102" rx="3" ry="4.5" transform="rotate(35 33 102)"/>
  <path class="ground" d="M20 289.5H370"/>
  </svg>`;
}
