import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { sesionAguasGuard } from './guards/sesion-aguas.guard';
import { ValidarAguasComponent } from './pages/validar-aguas/validar-aguas.component';
import { InicioAguasComponent } from './pages/inicio-aguas/inicio-aguas.component';
import { RegistroAguasComponent } from './pages/registro-aguas/registro-aguas.component';
import { EstanqueFormComponent } from './pages/estanque-form/estanque-form.component';

const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'inicio' },
  { path: 'validar', component: ValidarAguasComponent },
  { path: 'inicio', component: InicioAguasComponent, canActivate: [sesionAguasGuard] },
  { path: 'registro', component: RegistroAguasComponent, canActivate: [sesionAguasGuard] },
  { path: 'estanques/nuevo', component: EstanqueFormComponent, canActivate: [sesionAguasGuard] },
  { path: 'estanques/:id', component: EstanqueFormComponent, canActivate: [sesionAguasGuard] },
  { path: '**', redirectTo: 'inicio' },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class AguasRoutingModule {}
