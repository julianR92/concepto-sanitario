import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { environments } from '../../../../environments/environments';
import { BreadcrumbItem } from '../../../shared/interfaces/miga.interface';
import { ValidatorsService } from '../../../shared/services/validator.service';
import { AccesoAguas, ErrorAguas } from '../../interfaces/aguas.interface';
import { AguasApiService } from '../../services/aguas-api.service';
import { SesionAguasService } from '../../services/sesion-aguas.service';

/**
 * Entrada al módulo de aguas. Usa la misma validación de los demás trámites:
 * NIT + número único de inscripción + reCAPTCHA.
 */
@Component({
  selector: 'app-validar-aguas',
  templateUrl: './validar-aguas.component.html',
  styleUrl: './validar-aguas.component.css',
})
export class ValidarAguasComponent implements OnInit {
  public siteKey: string = environments.siteKey;

  public breadcrumbItems: BreadcrumbItem[] = [
    { label: 'Inicio', url: 'https://www.bucaramanga.gov.co/', ngLink: false },
    { label: 'Concepto Sanitario', url: '/', ngLink: true },
    { label: 'Establecimientos', url: '/establecimientos', ngLink: true },
    { label: 'Calidad del agua', url: '', ngLink: false },
  ];
  public titulo: string = 'TRÁMITE DE CONCEPTO SANITARIO';
  public subitulo: string = 'Reporte de calidad del agua';

  public isLoading = false;

  public myForm: FormGroup = this.fb.group({
    nit: [
      '',
      [
        Validators.required,
        Validators.minLength(5),
        Validators.maxLength(12),
        Validators.pattern(this.vs.numberPattern),
      ],
    ],
    inscripcion: [
      '',
      [
        Validators.required,
        Validators.minLength(9),
        Validators.maxLength(9),
        Validators.pattern(this.vs.inscripcionPattern),
      ],
    ],
    recaptcha: ['', Validators.required],
  });

  constructor(
    private fb: FormBuilder,
    private vs: ValidatorsService,
    private api: AguasApiService,
    private sesion: SesionAguasService,
    private router: Router
  ) {}

  ngOnInit(): void {
    sessionStorage.clear();
  }

  onSubmit(): void {
    if (this.myForm.invalid) {
      this.myForm.markAllAsTouched();
      return;
    }

    const { nit, inscripcion, recaptcha } = this.myForm.value;
    this.isLoading = true;

    this.api.acceso(nit, inscripcion, recaptcha).subscribe({
      next: (acceso) => this.entrar(acceso, inscripcion),
      error: (error: unknown) => {
        this.isLoading = false;
        this.mostrarError(error, nit, inscripcion);
      },
    });
  }

  private entrar(acceso: AccesoAguas, inscripcion: string): void {
    // El reporte de agua para consumo humano (Módulo 2) todavía no está disponible.
    if (acceso.modulo === 'CONSUMO') {
      this.isLoading = false;
      this.myForm.get('recaptcha')?.reset();
      Swal.fire({
        title: 'Próximamente',
        text: 'El reporte de agua para consumo humano estará disponible próximamente.',
        icon: 'info',
      });
      return;
    }

    this.sesion.iniciar(acceso);
    Swal.fire({
      title: 'Atencion!',
      text: `Inscripcion: ${inscripcion} validada exitosamente`,
      icon: 'success',
    });
    this.router.navigate(['/establecimientos/aguas/inicio']);
  }

  private mostrarError(error: unknown, nit: string, inscripcion: string): void {
    // Los errores de red y 5xx ya los muestra la alerta global del portal.
    if (!(error instanceof HttpErrorResponse)) {
      this.myForm.get('recaptcha')?.reset();
      return;
    }

    const cuerpo = (error.error ?? {}) as ErrorAguas;

    switch (error.status) {
      case 404:
        Swal.fire({
          title: 'Atencion!',
          text: `Inscripcion: ${inscripcion} no encontrada para el nit ${nit}`,
          icon: 'warning',
        });
        this.myForm.reset();
        return;

      case 403:
        Swal.fire({
          title: 'No habilitado',
          text: cuerpo.message ?? 'El establecimiento no está habilitado para este módulo.',
          icon: 'error',
        });
        break;

      case 422:
        Swal.fire({
          title: 'Revisa los datos',
          text: Object.values(cuerpo.errors ?? {}).flat().join(' ') || 'Los datos no son válidos.',
          icon: 'warning',
        });
        break;

      case 429:
        Swal.fire({
          title: 'Demasiados intentos',
          text: 'Intenta de nuevo en unos minutos.',
          icon: 'warning',
        });
        break;

      default:
        Swal.fire({
          title: 'Oops...',
          text: 'No fue posible validar la inscripción. Intenta de nuevo más tarde.',
          icon: 'error',
        });
    }

    this.myForm.get('recaptcha')?.reset();
  }

  onlyNumbers(event: KeyboardEvent): boolean {
    return this.vs.onlyNumbers(event);
  }
  toUpperCase(event: Event): string {
    return this.vs.toUpper(event);
  }
  isValidField(field: string) {
    return this.vs.isValidField(this.myForm, field);
  }
  getFieldError(field: string, msj?: string | any) {
    return this.vs.getFieldError(this.myForm, field, msj);
  }
}
