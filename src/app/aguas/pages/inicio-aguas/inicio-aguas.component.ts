import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import Swal from 'sweetalert2';
import { ToastrService } from 'ngx-toastr';
import { BreadcrumbItem } from '../../../shared/interfaces/miga.interface';
import {
  CatalogosAguas,
  CierreEstanque,
  EstablecimientoAguas,
  Estanque,
  OpcionCatalogo,
  RegistroAguas,
} from '../../interfaces/aguas.interface';
import { AguasApiService } from '../../services/aguas-api.service';
import { SesionAguasService } from '../../services/sesion-aguas.service';
import { errorDeAguas } from '../../utils/formularios';

/** Pantalla de inicio del módulo: datos del establecimiento, registro de aguas y estanques. */
@Component({
  selector: 'app-inicio-aguas',
  templateUrl: './inicio-aguas.component.html',
  styleUrl: './inicio-aguas.component.css',
})
export class InicioAguasComponent implements OnInit {
  public breadcrumbItems: BreadcrumbItem[] = [
    { label: 'Inicio', url: 'https://www.bucaramanga.gov.co/', ngLink: false },
    { label: 'Concepto Sanitario', url: '/', ngLink: true },
    { label: 'Establecimientos', url: '/establecimientos', ngLink: true },
    { label: 'Calidad del agua', url: '', ngLink: false },
  ];
  public titulo: string = 'TRÁMITE DE CONCEPTO SANITARIO';
  public subitulo: string = 'Reporte de calidad del agua';

  public establecimiento: EstablecimientoAguas | null = null;
  public registro: RegistroAguas | null = null;
  public estanques: Estanque[] = [];
  public catalogos: CatalogosAguas | null = null;
  public isLoading = true;

  constructor(
    private api: AguasApiService,
    private sesion: SesionAguasService,
    private router: Router,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    // Se muestra lo que ya se tiene de la validación y se confirma con la API (verifica el token).
    this.establecimiento = this.sesion.obtener()?.establecimiento ?? null;
    this.cargar();
  }

  private cargar(): void {
    this.isLoading = true;
    forkJoin({
      datos: this.api.inscripcion(),
      // Los catálogos solo dan los textos de las listas: si fallan, se muestran los valores tal cual.
      catalogos: this.catalogos ? of(this.catalogos) : this.api.catalogos().pipe(catchError(() => of(null))),
    }).subscribe({
      next: ({ datos, catalogos }) => {
        this.establecimiento = datos.establecimiento;
        this.registro = datos.registro_aguas;
        this.estanques = datos.estanques;
        this.catalogos = catalogos;
        this.isLoading = false;
      },
      // 401: el interceptor cierra la sesión y lleva a validar. Otros errores: alerta global.
      error: () => {
        this.isLoading = false;
      },
    });
  }

  /** Texto de una opción de catálogo; si no se encuentra, el valor guardado. */
  etiqueta(lista: keyof Omit<CatalogosAguas, 'ajustes'>, valor: string | null): string {
    if (!valor) return 'Sin información';
    const opciones: OpcionCatalogo[] = this.catalogos?.[lista] ?? [];
    return opciones.find((opcion) => opcion.valor === valor)?.etiqueta ?? valor;
  }

  /** Cerrar no elimina el estanque: conserva su historial y sus reportes. */
  cerrar(estanque: Estanque): void {
    const hoy = new Date().toLocaleDateString('en-CA'); // AAAA-MM-DD en hora local

    Swal.fire({
      titleText: `Cerrar «${estanque.nombre}»`,
      html: `
        <p style="font-size:.9rem">El estanque no se elimina: conserva su historial, pero ya no podrás reportar sobre él.</p>
        <label for="swal-fecha" style="display:block;text-align:left;font-size:.9rem">Fecha de cierre*</label>
        <input id="swal-fecha" type="date" class="swal2-input" style="margin:.25rem 0 1rem;width:100%" max="${hoy}" value="${hoy}">
        <label for="swal-motivo" style="display:block;text-align:left;font-size:.9rem">Motivo*</label>
        <textarea id="swal-motivo" class="swal2-textarea" style="margin:.25rem 0 0;width:100%" maxlength="255" placeholder="Ejemplo: se retiró el jacuzzi"></textarea>`,
      showCancelButton: true,
      confirmButtonText: 'Cerrar estanque',
      cancelButtonText: 'Cancelar',
      focusConfirm: false,
      preConfirm: (): CierreEstanque | false => {
        const fecha = (document.getElementById('swal-fecha') as HTMLInputElement).value;
        const motivo = (document.getElementById('swal-motivo') as HTMLTextAreaElement).value.trim();
        if (!fecha || fecha > hoy) {
          Swal.showValidationMessage('Indica una fecha de cierre que no sea futura');
          return false;
        }
        if (motivo.length < 5) {
          Swal.showValidationMessage('Escribe el motivo del cierre (mínimo 5 caracteres)');
          return false;
        }
        return { fecha_cierre: fecha, motivo_cierre: motivo };
      },
    }).then((resultado) => {
      if (!resultado.isConfirmed || !resultado.value) return;

      this.api.cerrarEstanque(estanque.id, resultado.value as CierreEstanque).subscribe({
        next: () => {
          this.toastr.success(`Estanque «${estanque.nombre}» cerrado`, 'Aguas');
          this.cargar();
        },
        error: (error: unknown) => {
          const datos = errorDeAguas(error);
          if (datos) {
            const detalle = Object.values(datos.cuerpo.errors ?? {}).flat().join(' ');
            this.toastr.error(detalle || datos.cuerpo.message || 'No fue posible cerrar el estanque.', 'Aguas');
            this.cargar();
          }
        },
      });
    });
  }

  salir(): void {
    this.sesion.cerrar();
    this.router.navigate(['/establecimientos']);
  }
}
