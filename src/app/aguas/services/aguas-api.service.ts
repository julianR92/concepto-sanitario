import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { environments } from '../../../environments/environments';
import {
  AccesoAguas,
  CatalogosAguas,
  CierreEstanque,
  DatosEstanque,
  DatosRegistro,
  Estanque,
  InscripcionAguas,
  RespuestaAguas,
} from '../interfaces/aguas.interface';

/** Único punto de llamadas a la API del módulo de aguas ({baseUrl}/aguas). */
@Injectable({ providedIn: 'root' })
export class AguasApiService {
  private readonly url: string = `${environments.baseUrl}/aguas`;

  constructor(private http: HttpClient) {}

  /** Valida NIT + inscripción y devuelve el token de sesión con los datos del establecimiento. */
  acceso(nit: string, inscripcion: string, recaptcha: string): Observable<AccesoAguas> {
    return this.http
      .post<RespuestaAguas<AccesoAguas>>(`${this.url}/acceso`, { nit, inscripcion, recaptcha })
      .pipe(map((respuesta) => respuesta.data));
  }

  /** Listas de los formularios y ajustes públicos. */
  catalogos(): Observable<CatalogosAguas> {
    return this.http
      .get<RespuestaAguas<CatalogosAguas>>(`${this.url}/catalogos`)
      .pipe(map((respuesta) => respuesta.data));
  }

  /** Datos del establecimiento de la sesión, su registro de aguas y sus estanques. */
  inscripcion(): Observable<InscripcionAguas> {
    return this.http
      .get<RespuestaAguas<InscripcionAguas>>(`${this.url}/inscripcion`)
      .pipe(map((respuesta) => respuesta.data));
  }

  /** Crea o actualiza los datos del vigilado. */
  guardarRegistro(datos: DatosRegistro): Observable<InscripcionAguas> {
    return this.http
      .put<RespuestaAguas<InscripcionAguas>>(`${this.url}/inscripcion`, datos)
      .pipe(map((respuesta) => respuesta.data));
  }

  crearEstanque(datos: DatosEstanque): Observable<Estanque> {
    return this.http
      .post<RespuestaAguas<Estanque>>(`${this.url}/estanques`, datos)
      .pipe(map((respuesta) => respuesta.data));
  }

  actualizarEstanque(id: number, datos: DatosEstanque): Observable<Estanque> {
    return this.http
      .put<RespuestaAguas<Estanque>>(`${this.url}/estanques/${id}`, datos)
      .pipe(map((respuesta) => respuesta.data));
  }

  /** Da de baja el estanque: no se elimina. */
  cerrarEstanque(id: number, cierre: CierreEstanque): Observable<Estanque> {
    return this.http
      .post<RespuestaAguas<Estanque>>(`${this.url}/estanques/${id}/cerrar`, cierre)
      .pipe(map((respuesta) => respuesta.data));
  }
}
