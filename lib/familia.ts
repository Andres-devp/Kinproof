import type { Familiar, GrafoFamiliar } from './types';

/** Datos 100% sintéticos. Las fechas son relativas a "hoy" para que la demo no envejezca. */
const hace = (dias: number) => new Date(Date.now() - dias * 864e5).toISOString();

export const GRAFO: GrafoFamiliar = {
  titular: {
    id: 'rosa',
    nombre: 'Rosa Méndez',
    relacion: 'madre',
    apodos: ['mamá', 'mami', 'Rosa'],
    pais: 'VE',
    telefonos: [{ numero: '+58 414 555 0001', verificadoDesde: '2021-03-01' }],
    belotag: '@rosa.mendez',
    dispositivoVerificado: { modelo: 'Samsung A14', ultimaActividad: hace(0), ciudad: 'Valencia' },
  },
  familiares: [
    {
      id: 'carlos',
      nombre: 'Carlos Méndez',
      relacion: 'hijo',
      apodos: ['Carlos', 'Carlitos'],
      pais: 'CL',
      telefonos: [{ numero: '+56 9 8123 4567', verificadoDesde: '2023-02-14' }],
      belotag: '@carlos.mendez',
      dispositivoVerificado: { modelo: 'iPhone 15', ultimaActividad: hace(0), ciudad: 'Santiago' },
      esGuardian: true,
    },
    {
      id: 'ana',
      nombre: 'Ana Méndez',
      relacion: 'hija',
      apodos: ['Ana', 'Anita'],
      pais: 'AR',
      telefonos: [{ numero: '+54 9 11 5555 0101', verificadoDesde: '2022-08-01' }],
      belotag: '@ana.mendez',
      dispositivoVerificado: { modelo: 'Moto G84', ultimaActividad: hace(1), ciudad: 'Buenos Aires' },
    },
    {
      id: 'luis',
      nombre: 'Luis Méndez',
      relacion: 'hijo',
      apodos: ['Luis', 'Luisito'],
      pais: 'ES',
      telefonos: [{ numero: '+34 612 555 010', verificadoDesde: '2024-01-10' }],
      belotag: '@luis.mendez',
      dispositivoVerificado: { modelo: 'Pixel 8', ultimaActividad: hace(3), ciudad: 'Madrid' },
    },
  ],
  cuentasHabituales: [
    { alias: 'Farmacia Saas', identificador: 'QR-FARMASAAS-VLN', riel: 'qr', claves: ['farmacia', 'saas'] },
    { alias: 'Abasto La Esquina', identificador: '0412-555-0300', riel: 'pago_movil', claves: ['abasto', 'la esquina'] },
    { alias: 'Sra. Carmen (vecina)', identificador: '0424-555-0042', riel: 'pago_movil', claves: ['carmen'] },
  ],
  movimientos: [
    { de: 'carlos', a: 'rosa', montoUSD: 150, fecha: hace(2), nota: 'Lo del mercado ❤️', pidioAlgo: false },
    { de: 'ana', a: 'rosa', montoUSD: 60, fecha: hace(9), nota: 'Para las medicinas', pidioAlgo: false },
    { de: 'luis', a: 'rosa', montoUSD: 80, fecha: hace(16), pidioAlgo: false },
    { de: 'carlos', a: 'rosa', montoUSD: 150, fecha: hace(32), pidioAlgo: false },
  ],
  recuerdos: [
    {
      pregunta: '¿Cómo se llamaba la perrita que teníamos en la casa de Valencia?',
      respuesta: 'Canela',
      aliasRespuesta: ['canela', 'la canela'],
    },
  ],
  reglasAceptadas: { pausaBeneficiarioNuevoUSD: 50, minutosEspera: 15, guardianId: 'carlos' },
};

export const BANDERA: Record<string, string> = { VE: '🇻🇪', CL: '🇨🇱', AR: '🇦🇷', ES: '🇪🇸', CO: '🇨🇴', BO: '🇧🇴' };

export const primerNombre = (f?: Familiar) => f?.nombre.split(' ')[0] ?? '';

export const familiarPorId = (id?: string) => GRAFO.familiares.find((f) => f.id === id);

export const guardian = () => familiarPorId(GRAFO.reglasAceptadas.guardianId)!;
