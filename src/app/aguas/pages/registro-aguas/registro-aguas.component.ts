import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ToastrService } from 'ngx-toastr';
import { BreadcrumbItem } from '../../../shared/interfaces/miga.interface';
import { ValidatorsService } from '../../../shared/services/validator.service';
import { DatosRegistro, EstablecimientoAguas, OpcionCatalogo } from '../../interfaces/aguas.interface';
import { AguasApiService } from '../../services/aguas-api.service';
import { aplicarErroresServidor, mensajeCampo } from '../../utils/formularios';

/** Datos del vigilado: se diligencian una vez y se pueden actualizar después. */
@Component({
  selector: 'app-registro-aguas',
  templateUrl: './registro-aguas.component.html',
  styleUrl: './registro-aguas.component.css',
})
export class RegistroAguasComponent implements OnInit {
  public breadcrumbItems: BreadcrumbItem[] = [
    { label: 'Inicio', url: 'https://www.bucaramanga.gov.co/', ngLink: false },
    { label: 'Concepto Sanitario', url: '/', ngLink: true },
    { label: 'Establecimientos', url: '/establecimientos', ngLink: true },
    { label: 'Calidad del agua', url: '/establecimientos/aguas/inicio', ngLink: true },
    { label: 'Registro', url: '', ngLink: false },
  ];
  public titulo: string = 'TRÁMITE DE CONCEPTO SANITARIO';
  public subitulo: string = 'Reporte de calidad del agua';

  public establecimiento: EstablecimientoAguas | null = null;
  public tiposVigilado: OpcionCatalogo[] = [];
  public isLoading = true;
  public guardando = false;
  private tieneEstanques = false;

  public myForm: FormGroup = this.fb.group({
    tipo_vigilado: ['', [Validators.required]],
    telefono_representante: ['', [Validators.pattern('^[0-9]{7,10}$')]],
    correo_reportes: ['', [Validators.email, Validators.maxLength(100)]],
  });

  constructor(
    private fb: FormBuilder,
    private vs: ValidatorsService,
    private api: AguasApiService,
    private router: Router,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    forkJoin({ catalogos: this.api.catalogos(), datos: this.api.inscripcion() }).subscribe({
      next: ({ catalogos, datos }) => {
        this.tiposVigilado = catalogos.tipos_vigilado;
        this.establecimiento = datos.establecimiento;
        this.tieneEstanques = datos.estanques.length > 0;
        if (datos.registro_aguas) {
          this.myForm.patchValue({
            tipo_vigilado: datos.registro_aguas.tipo_vigilado,
            telefono_representante: datos.registro_aguas.telefono_representante ?? '',
            correo_reportes: datos.registro_aguas.correo_reportes ?? '',
          });
        }
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
        this.router.navigate(['/establecimientos/aguas/inicio']);
      },
    });
  }

  onSubmit(): void {
    if (this.myForm.invalid) {
      this.myForm.markAllAsTouched();
      return;
    }

    const valores = this.myForm.value;
    const datos: DatosRegistro = {
      tipo_vigilado: valores.tipo_vigilado,
      telefono_representante: valores.telefono_representante || null,
      correo_reportes: valores.correo_reportes || null,
    };

    this.guardando = true;
    this.api.guardarRegistro(datos).subscribe({
      next: () => {
        this.toastr.success('Datos del registro guardados', 'Aguas');
        // Sin estanques todavía: el siguiente paso es registrar el primero.
        this.router.navigate([
          this.tieneEstanques ? '/establecimientos/aguas/inicio' : '/establecimientos/aguas/estanques/nuevo',
        ]);
      },
      error: (error: unknown) => {
        this.guardando = false;
        if (!aplicarErroresServidor(this.myForm, error)) {
          this.toastr.error('No fue posible guardar el registro. Intenta de nuevo.', 'Aguas');
        }
      },
    });
  }

  onlyNumbers(event: KeyboardEvent): boolean {
    return this.vs.onlyNumbers(event);
  }
  mensaje(campo: string): string | null {
    return mensajeCampo(this.myForm, campo);
  }
}
