import { Injectable } from '@angular/core';
import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest,
} from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, Observable, throwError } from 'rxjs';
import { ToastrService } from 'ngx-toastr';
import { environments } from '../../environments/environments';
import { SesionAguasService } from '../aguas/services/sesion-aguas.service';

/**
 * Agrega el token del vigilado a las peticiones del módulo de aguas.
 * Si la API responde 401 (sesión vencida o inválida) cierra la sesión y vuelve a la validación.
 * Debe registrarse en AppModule: un interceptor de un módulo de carga diferida no se aplica.
 */
@Injectable()
export class AguasAuthInterceptor implements HttpInterceptor {
  private readonly urlAguas: string = `${environments.baseUrl}/aguas/`;

  constructor(
    private sesion: SesionAguasService,
    private router: Router,
    private toastr: ToastrService
  ) {}

  intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const esAguas = request.url.startsWith(this.urlAguas);
    const esAcceso = request.url === `${this.urlAguas}acceso`;
    if (!esAguas || esAcceso) {
      return next.handle(request);
    }

    const token = this.sesion.token();
    const authReq = token
      ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
      : request;

    return next.handle(authReq).pipe(
      catchError((error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status === 401) {
          this.sesion.cerrar();
          this.toastr.warning('Tu sesión venció. Valida de nuevo tu NIT e inscripción.', 'Aguas');
          this.router.navigate(['/establecimientos/aguas/validar']);
        }
        return throwError(() => error);
      })
    );
  }
}
