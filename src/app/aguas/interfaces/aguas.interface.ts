export type ModuloAguas = 'PISCINAS' | 'CONSUMO';

/** Datos del establecimiento que la API entrega en solo lectura (no incluye el id). */
export interface EstablecimientoAguas {
  inscripcion: string;
  nit: string;
  razon_social: string;
  nombre_comercial: string | null;
  direccion: string | null;
  complemento_direccion: string | null;
  barrio: string | null;
  comuna: string | null;
  actividad: string | null;
  sector: string | null;
  representante_legal: string | null;
}

/** Datos del vigilado que se pueden editar (PUT /aguas/inscripcion). */
export interface DatosRegistro {
  tipo_vigilado: string;
  telefono_representante: string | null;
  correo_reportes: string | null;
}

/** Registro de aguas: BORRADOR hasta que tiene al menos un estanque activo. */
export interface RegistroAguas extends DatosRegistro {
  estado: 'BORRADOR' | 'ACTIVA' | 'INACTIVA';
  area_total_m2: number | null;
  fecha_inscripcion: string | null;
}

/** Datos de un estanque que se envían al crear o editar. */
export interface DatosEstanque {
  nombre: string;
  tipo_estructura: string;
  uso: string;
  area_m2: number;
  volumen_m3: number | null;
  cubierta: boolean;
  desinfectante: string;
  aerosolizada: boolean;
  climatizada: boolean;
  fuente_abastecimiento: string | null;
  permiso_captacion: boolean | null;
  dosificacion: string | null;
}

export interface Estanque extends DatosEstanque {
  id: number;
  estado: 'ACTIVO' | 'CIERRE TEMPORAL' | 'CERRADO';
  fecha_cierre: string | null;
  motivo_cierre: string | null;
}

export interface CierreEstanque {
  fecha_cierre: string;
  motivo_cierre: string;
}

export interface OpcionCatalogo {
  valor: string;
  etiqueta: string;
}

/** Respuesta de GET /aguas/catalogos: las listas nunca van escritas en el HTML. */
export interface CatalogosAguas {
  tipos_vigilado: OpcionCatalogo[];
  tipos_estructura: OpcionCatalogo[];
  usos: OpcionCatalogo[];
  desinfectantes: OpcionCatalogo[];
  fuentes_abastecimiento: OpcionCatalogo[];
  dosificaciones: OpcionCatalogo[];
  ajustes: { pdf_max_mb: number };
}

/** Respuesta de GET y PUT /aguas/inscripcion */
export interface InscripcionAguas {
  modulo: ModuloAguas;
  establecimiento: EstablecimientoAguas;
  registro_aguas: RegistroAguas | null;
  estanques: Estanque[];
}

/** Respuesta de POST /aguas/acceso */
export interface AccesoAguas extends InscripcionAguas {
  token: string;
  expira_en_minutos: number;
}

export interface RespuestaAguas<T> {
  data: T;
}

/** Cuerpo de los errores 4xx de la API de aguas */
export interface ErrorAguas {
  codigo?: string;
  message?: string;
  errors?: Record<string, string[]>;
}

/** Lo que el portal guarda (cifrado) mientras dura la sesión */
export interface SesionAguas {
  token: string;
  modulo: ModuloAguas;
  establecimiento: EstablecimientoAguas;
  /** Momento en que vence, en milisegundos (Date.now()) */
  expira: number;
}
