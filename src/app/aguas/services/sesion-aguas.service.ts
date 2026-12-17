import { Injectable } from '@angular/core';
import * as CryptoJS from 'crypto-js';
import { environments } from '../../../environments/environments';
import { AccesoAguas, SesionAguas } from '../interfaces/aguas.interface';

/**
 * Sesión del vigilado en el módulo de aguas. Se guarda cifrada en sessionStorage,
 * con la misma técnica que usa el resto del portal para `encryptedData`.
 */
@Injectable({ providedIn: 'root' })
export class SesionAguasService {
  private readonly clave = 'aguasSesion';
  private readonly secretKey: string = environments.SECRET_KEY;

  iniciar(acceso: AccesoAguas): void {
    const sesion: SesionAguas = {
      token: acceso.token,
      modulo: acceso.modulo,
      establecimiento: acceso.establecimiento,
      expira: Date.now() + acceso.expira_en_minutos * 60 * 1000,
    };
    const cifrado = CryptoJS.AES.encrypt(JSON.stringify(sesion), this.secretKey).toString();
    sessionStorage.setItem(this.clave, cifrado);
  }

  /** Sesión vigente, o null si no hay, está dañada o ya venció. */
  obtener(): SesionAguas | null {
    const cifrado = sessionStorage.getItem(this.clave);
    if (!cifrado) return null;

    try {
      const bytes = CryptoJS.AES.decrypt(cifrado, this.secretKey);
      const sesion = JSON.parse(bytes.toString(CryptoJS.enc.Utf8)) as SesionAguas;
      if (!sesion?.token || sesion.expira <= Date.now()) {
        this.cerrar();
        return null;
      }
      return sesion;
    } catch {
      this.cerrar();
      return null;
    }
  }

  token(): string | null {
    return this.obtener()?.token ?? null;
  }

  cerrar(): void {
    sessionStorage.removeItem(this.clave);
  }
}
