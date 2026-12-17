import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { RecaptchaFormsModule, RecaptchaModule } from 'ng-recaptcha-2';
import { SharedModule } from '../shared/shared.module';
import { MainModule } from '../main/main.module';
import { AguasRoutingModule } from './aguas-routing.module';
import { DecimalDirective } from './directives/decimal.directive';
import { ValidarAguasComponent } from './pages/validar-aguas/validar-aguas.component';
import { InicioAguasComponent } from './pages/inicio-aguas/inicio-aguas.component';
import { RegistroAguasComponent } from './pages/registro-aguas/registro-aguas.component';
import { EstanqueFormComponent } from './pages/estanque-form/estanque-form.component';

/** Módulo «Aguas» (PISC-001): se carga bajo /establecimientos/aguas. */
@NgModule({
  declarations: [
    ValidarAguasComponent,
    InicioAguasComponent,
    RegistroAguasComponent,
    EstanqueFormComponent,
    DecimalDirective,
  ],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RecaptchaModule,
    RecaptchaFormsModule,
    SharedModule,
    MainModule,
    AguasRoutingModule,
  ],
})
export class AguasModule {}
