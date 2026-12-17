import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ToastrService } from 'ngx-toastr';
import { BreadcrumbItem } from '../../../shared/interfaces/miga.interface';
import { CatalogosAguas, DatosEstanque, EstablecimientoAguas, Estanque } from '../../interfaces/aguas.interface';
import { AguasApiService } from '../../services/aguas-api.service';
import { aNumero, aplicarErroresServidor, decimalPositivo, errorDeAguas, mensajeCampo } from '../../utils/formularios';

/** Alta y edición de un estanque (piscina o estructura similar). */
@Component({
  selector: 'app-estanque-form',
  templateUrl: './estanque-form.component.html',
  styleUrl: './estanque-form.component.css',
})
export class EstanqueFormComponent implements OnInit {
  /** Valor del catálogo con el que se pregunta por el permiso de captación. */
  private readonly FUENTE_NATURAL = 'FUENTE NATURAL O CRUDA';

  public breadcrumbItems: BreadcrumbItem[] = [
    { label: 'Inicio', url: 'https://www.bucaramanga.gov.co/', ngLink: false },
    { label: 'Concepto Sanitario', url: '/', ngLink: true },
    { label: 'Establecimientos', url: '/establecimientos', ngLink: true },
    { label: 'Calidad del agua', url: '/establecimientos/aguas/inicio', ngLink: true },
    { label: 'Estanque', url: '', ngLink: false },
  ];
  public titulo: string = 'TRÁMITE DE CONCEPTO SANITARIO';
  public subitulo: string = 'Reporte de calidad del agua';

  public establecimiento: EstablecimientoAguas | null = null;
  public catalogos: CatalogosAguas | null = null;
  /** null = estanque nuevo */
  public estanqueId: number | null = null;
  public isLoading = true;
  public guardando = false;

  public myForm: FormGroup = this.fb.group({
    nombre: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]],
    tipo_estructura: ['', [Validators.required]],
    uso: ['', [Validators.required]],
    area_m2: ['', [Validators.required, decimalPositivo]],
    volumen_m3: ['', [decimalPositivo]],
    cubierta: [null, [Validators.required]],
    desinfectante: ['', [Validators.required]],
    aerosolizada: [null, [Validators.required]],
    climatizada: [null, [Validators.required]],
    fuente_abastecimiento: [''],
    permiso_captacion: [null],
    dosificacion: [''],
  });

  constructor(
    private fb: FormBuilder,
    private api: AguasApiService,
    private route: ActivatedRoute,
    private router: Router,
    private toastr: ToastrService
  ) {}

  get esFuenteNatural(): boolean {
    return this.myForm.value.fuente_abastecimiento === this.FUENTE_NATURAL;
  }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    this.estanqueId = id ? Number(id) : null;

    forkJoin({ catalogos: this.api.catalogos(), datos: this.api.inscripcion() }).subscribe({
      next: ({ catalogos, datos }) => {
        this.catalogos = catalogos;
        this.establecimiento = datos.establecimiento;

        // Sin los datos del vigilado no se pueden registrar estanques.
        if (!datos.registro_aguas) {
          this.router.navigate(['/establecimientos/aguas/registro']);
          return;
        }

        if (this.estanqueId !== null) {
          const estanque = datos.estanques.find((e) => e.id === this.estanqueId);
          if (!estanque || estanque.estado === 'CERRADO') {
            this.toastr.warning(
              estanque ? 'El estanque está cerrado y ya no se puede modificar.' : 'No encontramos el estanque solicitado.',
              'Aguas'
            );
            this.router.navigate(['/establecimientos/aguas/inicio']);
            return;
          }
          this.cargar(estanque);
        }

        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
        this.router.navigate(['/establecimientos/aguas/inicio']);
      },
    });
  }

  private cargar(estanque: Estanque): void {
    this.myForm.patchValue({
      nombre: estanque.nombre,
      tipo_estructura: estanque.tipo_estructura,
      uso: estanque.uso,
      area_m2: this.comoTexto(estanque.area_m2),
      volumen_m3: this.comoTexto(estanque.volumen_m3),
      cubierta: estanque.cubierta,
      desinfectante: estanque.desinfectante,
      aerosolizada: estanque.aerosolizada,
      climatizada: estanque.climatizada,
      fuente_abastecimiento: estanque.fuente_abastecimiento ?? '',
      permiso_captacion: estanque.permiso_captacion,
      dosificacion: estanque.dosificacion ?? '',
    });
  }

  /** Número como lo escribe el usuario: con coma decimal. */
  private comoTexto(valor: number | null): string {
    return valor === null ? '' : String(valor).replace('.', ',');
  }

  onSubmit(): void {
    if (this.myForm.invalid) {
      this.myForm.markAllAsTouched();
      return;
    }

    const v = this.myForm.value;
    const datos: DatosEstanque = {
      nombre: String(v.nombre).trim(),
      tipo_estructura: v.tipo_estructura,
      uso: v.uso,
      area_m2: aNumero(v.area_m2) as number,
      volumen_m3: aNumero(v.volumen_m3),
      cubierta: v.cubierta,
      desinfectante: v.desinfectante,
      aerosolizada: v.aerosolizada,
      climatizada: v.climatizada,
      fuente_abastecimiento: v.fuente_abastecimiento || null,
      // El permiso de captación solo aplica a fuente natural o cruda.
      permiso_captacion: this.esFuenteNatural ? v.permiso_captacion : null,
      dosificacion: v.dosificacion || null,
    };

    const peticion =
      this.estanqueId === null ? this.api.crearEstanque(datos) : this.api.actualizarEstanque(this.estanqueId, datos);

    this.guardando = true;
    peticion.subscribe({
      next: (estanque) => {
        this.toastr.success(
          `Estanque «${estanque.nombre}» ${this.estanqueId === null ? 'registrado' : 'actualizado'}`,
          'Aguas'
        );
        this.router.navigate(['/establecimientos/aguas/inicio']);
      },
      error: (error: unknown) => {
        this.guardando = false;
        if (aplicarErroresServidor(this.myForm, error)) return;

        const datosError = errorDeAguas(error);
        if (datosError?.status === 409 || datosError?.status === 404) {
          this.toastr.warning(datosError.cuerpo.message ?? 'No fue posible guardar el estanque.', 'Aguas');
          this.router.navigate(['/establecimientos/aguas/inicio']);
        } else if (datosError) {
          this.toastr.error(datosError.cuerpo.message ?? 'No fue posible guardar el estanque.', 'Aguas');
        }
      },
    });
  }

  mensaje(campo: string): string | null {
    return mensajeCampo(this.myForm, campo);
  }
}
