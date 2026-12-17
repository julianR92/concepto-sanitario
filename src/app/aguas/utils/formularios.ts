import { HttpErrorResponse } from '@angular/common/http';
import { AbstractControl, FormGroup, ValidationErrors } from '@angular/forms';
import { ErrorAguas } from '../interfaces/aguas.interface';

/** Convierte lo digitado ("7,3" o "7.3") en número; null si está vacío o no es un número. */
export function aNumero(valor: unknown): number | null {
  if (valor === null || valor === undefined) return null;
  const texto = String(valor).trim().replace(',', '.');
  if (texto === '') return null;
  const numero = Number(texto);
  return Number.isFinite(numero) ? numero : null;
}

/** Validador: si hay valor, debe ser un número mayor que 0. Vacío lo decide `required`. */
export function decimalPositivo(control: AbstractControl): ValidationErrors | null {
  const texto = String(control.value ?? '').trim();
  if (texto === '') return null;
  const numero = aNumero(texto);
  return numero !== null && numero > 0 ? null : { decimalPositivo: true };
}

/** Cuerpo de un error 4xx de la API de aguas, o null si el error es de otro tipo. */
export function errorDeAguas(error: unknown): { status: number; cuerpo: ErrorAguas } | null {
  if (!(error instanceof HttpErrorResponse)) return null;
  return { status: error.status, cuerpo: (error.error ?? {}) as ErrorAguas };
}

/**
 * Lleva los errores de validación del servidor (422) a cada control del formulario.
 * Devuelve true si marcó al menos un campo. El error desaparece cuando el usuario edita el campo.
 */
export function aplicarErroresServidor(form: FormGroup, error: unknown): boolean {
  const datos = errorDeAguas(error);
  if (!datos || datos.status !== 422 || !datos.cuerpo.errors) return false;

  let marcado = false;
  for (const [campo, mensajes] of Object.entries(datos.cuerpo.errors)) {
    const control = form.get(campo);
    if (control) {
      control.setErrors({ servidor: mensajes[0] });
      control.markAsTouched();
      marcado = true;
    }
  }
  return marcado;
}

/** Mensaje del primer error de un campo ya tocado; null si no hay nada que mostrar. */
export function mensajeCampo(form: FormGroup, campo: string): string | null {
  const control = form.get(campo);
  if (!control || !control.errors || !control.touched) return null;

  const errores = control.errors;
  if (errores['servidor']) return errores['servidor'];
  if (errores['required']) return 'Este campo es requerido';
  if (errores['minlength']) return `Mínimo ${errores['minlength'].requiredLength} caracteres`;
  if (errores['maxlength']) return `Máximo ${errores['maxlength'].requiredLength} caracteres`;
  if (errores['email']) return 'El correo no tiene un formato válido';
  if (errores['decimalPositivo']) return 'Debe ser un número mayor que 0';
  if (errores['pattern']) return 'Formato incorrecto';
  return 'Valor no válido';
}
