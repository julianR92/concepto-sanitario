import { Directive, ElementRef, HostListener, Input, Optional, Self } from '@angular/core';
import { NgControl } from '@angular/forms';

/**
 * Campo decimal: acepta coma o punto como separador, bloquea letras y limita los decimales.
 * Uso: <input appDecimal="2" formControlName="area_m2">. El valor se convierte a número con aNumero().
 */
@Directive({ selector: '[appDecimal]' })
export class DecimalDirective {
  /** Máximo de decimales permitidos. */
  @Input('appDecimal') decimales: number | string = 2;

  constructor(
    private elemento: ElementRef<HTMLInputElement>,
    @Optional() @Self() private control: NgControl | null
  ) {}

  @HostListener('input')
  alEscribir(): void {
    const input = this.elemento.nativeElement;
    const maximo = Number(this.decimales) || 2;

    let valor = input.value.replace(/[^0-9.,]/g, '');
    const separador = valor.search(/[.,]/);
    if (separador >= 0) {
      const decimales = valor.slice(separador + 1).replace(/[.,]/g, '').slice(0, maximo);
      valor = valor.slice(0, separador + 1) + decimales;
    }

    if (valor !== input.value) {
      input.value = valor;
    }
    if (this.control?.control && this.control.control.value !== valor) {
      this.control.control.setValue(valor, { emitEvent: false });
    }
  }
}
