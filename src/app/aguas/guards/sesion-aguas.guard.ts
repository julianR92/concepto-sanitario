import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SesionAguasService } from '../services/sesion-aguas.service';

/** Sin sesión vigente no se entra a las pantallas del módulo: se envía a validar. */
export const sesionAguasGuard: CanActivateFn = () => {
  const sesion = inject(SesionAguasService);
  const router = inject(Router);

  return sesion.obtener() ? true : router.createUrlTree(['/establecimientos/aguas/validar']);
};
