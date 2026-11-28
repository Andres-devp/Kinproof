/**
 * Diagrama de arquitectura de Kinproof en SVG (sin librerías).
 * Fila de arriba: el camino del mensaje. Fila de abajo: la confirmación humana y Belo.
 */

const C = {
  tinta: '#121212',
  tinta2: '#57524a',
  tinta3: '#8b857b',
  linea: '#d6cfc2',
  papel: '#f2efe9',
  papel2: '#e8e3d9',
  blanco: '#ffffff',
  cobalto: '#2340f5',
  cobaltoClaro: '#e4e8ff',
  verde: '#0f8a4b',
  ambar: '#db8a00',
  rojo: '#d63a2f',
};

const mono = 'var(--font-geist-mono), ui-monospace, monospace';
const display = '"Cabinet Grotesk", Satoshi, sans-serif';
const sans = 'Satoshi, ui-sans-serif, sans-serif';

function Nodo({
  x, y, w, h, n, titulo, sub, oscuro = false, ia = false,
}: { x: number; y: number; w: number; h: number; n?: string; titulo: string; sub: string[]; oscuro?: boolean; ia?: boolean }) {
  const fondo = oscuro ? C.tinta : C.blanco;
  const texto = oscuro ? C.blanco : C.tinta;
  const suave = oscuro ? 'rgba(255,255,255,.65)' : C.tinta2;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={14} fill={fondo} stroke={oscuro ? C.tinta : C.linea} />
      {n && (
        <text x={x + 16} y={y + 26} fontFamily={mono} fontSize={11} letterSpacing={1} fill={oscuro ? 'rgba(255,255,255,.55)' : C.tinta3}>
          {n}
        </text>
      )}
      {ia && (
        <g>
          <rect x={x + w - 46} y={y + 13} width={32} height={18} rx={9} fill={C.cobaltoClaro} />
          <text x={x + w - 30} y={y + 26} textAnchor="middle" fontFamily={mono} fontSize={10.5} fontWeight={600} fill={C.cobalto}>
            IA
          </text>
        </g>
      )}
      <text x={x + 16} y={y + 58} fontFamily={display} fontWeight={800} fontSize={24} letterSpacing={-0.4} fill={texto}>
        {titulo}
      </text>
      {sub.map((s, i) => (
        <text key={s} x={x + 16} y={y + 82 + i * 18} fontFamily={sans} fontSize={13} fill={suave}>
          {s}
        </text>
      ))}
    </g>
  );
}

function Flecha({ d, etiqueta, ex, ey, punteada = false, color = C.tinta }: { d: string; etiqueta?: string; ex?: number; ey?: number; punteada?: boolean; color?: string }) {
  return (
    <g>
      <path d={d} fill="none" stroke={color} strokeWidth={1.6} strokeDasharray={punteada ? '4 5' : undefined} markerEnd={`url(#punta-${color === C.tinta ? 'tinta' : 'cobalto'})`} />
      {etiqueta && ex !== undefined && ey !== undefined && (
        <g>
          <rect x={ex - etiqueta.length * 3.4 - 8} y={ey - 11} width={etiqueta.length * 6.8 + 16} height={20} rx={10} fill={C.papel} />
          <text x={ex} y={ey + 3.5} textAnchor="middle" fontFamily={mono} fontSize={10.5} fill={C.tinta2}>
            {etiqueta}
          </text>
        </g>
      )}
    </g>
  );
}

export function DiagramaArquitectura() {
  return (
    <figure className="overflow-x-auto rounded-[20px] border border-linea bg-papel p-3 sm:p-5">
      <svg viewBox="0 0 1180 600" className="min-w-[860px]" role="img" aria-labelledby="diag-t diag-d">
        <title id="diag-t">Arquitectura de Kinproof</title>
        <desc id="diag-d">
          El mensaje que recibe Rosa pasa por tres pasos: Claude extrae los hechos, un motor de reglas decide contra el grafo familiar verificado y Claude
          explica el veredicto. Si Rosa igual quiere pagar a una cuenta nueva, entra la pausa de cuidado y su guardián Carlos confirma o bloquea. Todo se
          conecta con la autorización en tiempo real de Belo.
        </desc>
        <defs>
          <marker id="punta-tinta" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 10 5 0 10z" fill={C.tinta} />
          </marker>
          <marker id="punta-cobalto" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 10 5 0 10z" fill={C.cobalto} />
          </marker>
          <pattern id="puntos" width="12" height="12" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="1" fill="rgba(18,18,18,.07)" />
          </pattern>
        </defs>

        <rect x="0" y="0" width="1180" height="600" fill="url(#puntos)" />

        {/* Zona de la IA: solo agrega fricción */}
        <rect x="214" y="42" width="742" height="206" rx="18" fill="none" stroke={C.cobalto} strokeOpacity={0.35} strokeDasharray="5 6" />
        <text x="232" y="34" fontFamily={mono} fontSize={11} letterSpacing={1} fill={C.cobalto}>
          SERVIDOR · /api/escudo · la IA solo puede subir el riesgo, nunca mover plata
        </text>

        {/* Teléfono de Rosa */}
        <g>
          <rect x="24" y="58" width="160" height="176" rx="22" fill={C.tinta} />
          <rect x="31" y="65" width="146" height="162" rx="16" fill={C.blanco} />
          <rect x="82" y="71" width="44" height="7" rx="3.5" fill={C.tinta} />
          <text x="44" y="100" fontFamily={mono} fontSize={10} letterSpacing={1} fill={C.tinta3}>
            ROSA · VE
          </text>
          <rect x="38" y="108" width="132" height="58" rx="10" fill={C.papel2} />
          <text x="48" y="131" fontFamily={sans} fontSize={10.5} fill={C.tinta}>“Soy Carlos, mami.</text>
          <text x="48" y="148" fontFamily={sans} fontSize={10.5} fill={C.tinta}>Número nuevo…”</text>
          <rect x="42" y="176" width="124" height="38" rx="10" fill={C.tinta} />
          <text x="104" y="200" textAnchor="middle" fontFamily={display} fontWeight={800} fontSize={15} fill={C.blanco}>
            ¿Eres tú?
          </text>
        </g>

        <Nodo x={250} y={72} w={190} h={148} n="01 · EXTRAER" titulo="Claude" sub={['texto o captura', '→ hechos en JSON']} ia />
        <Nodo x={490} y={58} w={210} h={176} n="02 · DECIDIR" titulo="Reglas" sub={['TypeScript, con tests', 'riesgo = max(reglas, IA)', 'la IA no puede bajarlo']} oscuro />
        <Nodo x={750} y={72} w={190} h={148} n="03 · EXPLICAR" titulo="Claude" sub={['solo con las pruebas', 'tono cálido + voz']} ia />

        {/* Veredicto */}
        <g>
          <rect x="990" y="58" width="166" height="176" rx="14" fill={C.blanco} stroke={C.linea} />
          <text x="1006" y="84" fontFamily={mono} fontSize={11} letterSpacing={1} fill={C.tinta3}>
            VEREDICTO
          </text>
          {[
            { c: C.rojo, t: 'Ese no es Carlos' },
            { c: C.ambar, t: 'Cuidado' },
            { c: C.verde, t: 'Es Carlos de verdad' },
          ].map((v, i) => (
            <g key={v.t}>
              <rect x="1006" y={98 + i * 30} width="140" height="22" rx="6" fill={v.c} />
              <text x="1015" y={113 + i * 30} fontFamily={sans} fontWeight={700} fontSize={11} fill={C.blanco}>
                {v.t}
              </text>
            </g>
          ))}
          <text x="1006" y="206" fontFamily={sans} fontSize={12.5} fill={C.tinta2}>
            3 pruebas + voz
          </text>
          <text x="1006" y="222" fontFamily={sans} fontSize={12.5} fill={C.tinta2}>
            (ElevenLabs)
          </text>
        </g>

        {/* Flechas fila superior */}
        <Flecha d="M184 146 H246" />
        <Flecha d="M440 146 H486" etiqueta="hechos" ex={463} ey={128} />
        <Flecha d="M700 146 H746" etiqueta="pruebas" ex={723} ey={128} />
        <Flecha d="M940 146 H986" />

        {/* Grafo familiar */}
        <g>
          <rect x="490" y="300" width="210" height="112" rx="14" fill={C.blanco} stroke={C.linea} />
          <text x="506" y="326" fontFamily={mono} fontSize={11} letterSpacing={1} fill={C.tinta3}>
            GRAFO FAMILIAR
          </text>
          {[
            ['teléfonos', 'dispositivos'],
            ['envíos', 'cuentas'],
          ].map((fila, f) => {
            let x = 506;
            return fila.map((t) => {
              const w = t.length * 7.2 + 22;
              const chip = (
                <g key={t}>
                  <rect x={x} y={339 + f * 32} width={w} height={24} rx={12} fill={C.papel2} />
                  <text x={x + w / 2} y={355 + f * 32} textAnchor="middle" fontFamily={sans} fontSize={11.5} fontWeight={600} fill={C.tinta}>
                    {t}
                  </text>
                </g>
              );
              x += w + 8;
              return chip;
            });
          })}
        </g>
        <Flecha d="M595 300 V238" punteada etiqueta="¿es su número?" ex={595} ey={270} />

        {/* Confirmación humana */}
        <Flecha d="M1073 234 V296" etiqueta="pagar igual" ex={1073} ey={266} color={C.cobalto} />
        <g>
          <rect x="990" y="300" width="166" height="112" rx="14" fill={C.cobaltoClaro} stroke={C.cobalto} strokeOpacity={0.4} />
          <text x="1006" y="326" fontFamily={mono} fontSize={11} letterSpacing={1} fill={C.cobalto}>
            PAUSA DE CUIDADO
          </text>
          <text x="1006" y="356" fontFamily={display} fontWeight={800} fontSize={20} fill={C.tinta}>
            15 min
          </text>
          <text x="1006" y="378" fontFamily={sans} fontSize={12.5} fill={C.tinta2}>
            regla que Rosa eligió
          </text>
          <text x="1006" y="395" fontFamily={sans} fontSize={12.5} fill={C.tinta2}>
            sin veto permanente
          </text>
        </g>
        <Flecha d="M990 356 H944" color={C.cobalto} />
        <g>
          <rect x="750" y="300" width="190" height="112" rx="14" fill={C.blanco} stroke={C.linea} />
          <text x="766" y="326" fontFamily={mono} fontSize={11} letterSpacing={1} fill={C.tinta3}>
            04 · CONFIRMAR
          </text>
          <text x="766" y="356" fontFamily={display} fontWeight={800} fontSize={20} fill={C.tinta}>
            Carlos, guardián
          </text>
          <rect x="766" y="370" width="82" height="26" rx="8" fill={C.rojo} />
          <text x="807" y="387" textAnchor="middle" fontFamily={sans} fontWeight={700} fontSize={11.5} fill={C.blanco}>
            No soy yo
          </text>
          <rect x="854" y="370" width="72" height="26" rx="8" fill={C.papel2} />
          <text x="890" y="387" textAnchor="middle" fontFamily={sans} fontWeight={700} fontSize={11.5} fill={C.tinta}>
            Sí, soy yo
          </text>
        </g>

        {/* Belo */}
        <g>
          <rect x="24" y="478" width="1132" height="96" rx="16" fill={C.tinta} />
          <text x="48" y="510" fontFamily={mono} fontSize={11} letterSpacing={1} fill="rgba(255,255,255,.55)">
            BELO · AUTORIZACIÓN EN TIEMPO REAL (BeloAdapter)
          </text>
          <text x="48" y="546" fontFamily={display} fontWeight={800} fontSize={22} fill={C.blanco}>
            Belotag = identidad · pago móvil en VE · comisión 0%
          </text>
          {[
            ['approve', C.verde, 730],
            ['hold', C.ambar, 830],
            ['notifyGuardian', C.cobalto, 950],
          ].map(([t, c, x]) => (
            <g key={t as string}>
              <rect x={x as number} y="524" width={(t as string).length * 8 + 26} height="30" rx="15" fill={c as string} />
              <text x={(x as number) + ((t as string).length * 8 + 26) / 2} y="544" textAnchor="middle" fontFamily={mono} fontSize={12} fill={C.blanco}>
                {t}
              </text>
            </g>
          ))}
        </g>
        <Flecha d="M845 412 V474" etiqueta="hold / approve" ex={845} ey={444} />
        <Flecha d="M595 474 V416" punteada etiqueta="belotags + historial" ex={595} ey={444} />
        <Flecha d="M104 474 V238" punteada etiqueta="pago móvil" ex={104} ey={360} />
      </svg>
      <figcaption className="mt-3 flex flex-wrap gap-x-5 gap-y-1 px-1 font-mono text-[11px] uppercase tracking-wide text-tinta-3">
        <span>
          <span className="mr-1.5 inline-block size-2 rounded-full bg-cobalto align-middle" />
          IA: extrae y explica
        </span>
        <span>
          <span className="mr-1.5 inline-block size-2 rounded-full bg-tinta align-middle" />
          Reglas: deciden
        </span>
        <span>
          <span className="mr-1.5 inline-block size-2 rounded-full bg-verde align-middle" />
          Humanos: confirman
        </span>
      </figcaption>
    </figure>
  );
}
