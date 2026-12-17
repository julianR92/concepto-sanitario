# PISC-001 — Módulo «Aguas» en el portal del ciudadano (Angular)

**Fecha:** 2026-12-16 · **Proyecto:** `C:\projects\concepto-sanitario` (portal `saneamiento.bucaramanga.gov.co/concepto`)
**Documentos del backend** (proyecto `C:\laragon\www\ivc\docs`): `PISC-001_PRD_modulo_aguas.md` (reglas, catálogo y contrato de la API) · `PISC-001_hoja_de_ruta.md` (fases) · `PISC-001_aguas_tablas_v2.sql`.

Este documento dice **qué se cambia y qué se crea en este proyecto** para que los establecimientos reporten la calidad del agua. Las reglas de negocio y los parámetros no se repiten aquí: están en el PRD. Donde este documento se aparta del PRD, lo dice (sección 3).

---

## 1. Qué se entrega en el portal

1. Una cuarta tarjeta **«Aguas»** en el menú `/#/establecimientos`, junto a *Actualiza tu información*, *Realiza tu Autoevaluación* y *Solicita tu visita*.
2. Entrada con **la misma validación de los otros trámites**: NIT + número único de inscripción + reCAPTCHA.
3. Dentro del módulo: datos del establecimiento en solo lectura, registro de estanques, reporte mensual por estanque con el PDF del laboratorio, y consulta del estado de cada reporte.

**No cambia:** el registro del establecimiento (inscripción IVC, `/#/establecimientos/validar` y `registrar`), actualizar, autoevaluación, visita y recordar inscripción. El número de inscripción sigue siendo el mismo `IVC000123`.

> Para no confundir: «inscripción» en este documento es siempre la **inscripción IVC** que ya existe. Lo que el PRD llama «inscripción de aguas» aquí se llama **registro de aguas** (datos del vigilado + estanques).

---

## 2. Cómo está hoy el portal (lo que se reutiliza)

| Tema | Estado actual | Archivo |
|---|---|---|
| Versión | Angular 18.0 con **NgModules** (no standalone), `strict` y `strictTemplates` activos | `package.json`, `tsconfig.json` |
| Rutas | `HashLocationStrategy`. `''` → inicio; `establecimientos` → `DashboardModule` (carga diferida) | `app-routing.module.ts`, `dashboard/dashboard-routing.module.ts` |
| Menú de trámites | Tres tarjetas `tarjeta-govco` en columnas `col-md-4`; la imagen se pone por CSS (`content: url(...)`) | `dashboard/pages/principal/` |
| Validación de entrada | NIT + inscripción + reCAPTCHA; el mismo formulario está copiado en tres pantallas | `actualizar/`, `validar-autoevaluacion/`, `validar-visita/` |
| Sesión | El `id` del establecimiento se guarda cifrado (AES, `SECRET_KEY`) en `sessionStorage.encryptedData`. Casi todas las pantallas hacen `sessionStorage.clear()` al iniciar | `validar-visita.component.ts`, `visita.component.ts` |
| Firma HMAC | Un interceptor firma **todas** las peticiones con `SECRET_HMAC` y envía `X-HMAC-SIGNATURE` | `interceptors/hmac.interceptors.ts` |
| Errores HTTP | Un interceptor convierte cualquier error en un `Error` genérico y muestra una alerta global. Se pierde el código y el cuerpo de la respuesta | `interceptors/error.interceptors.ts` |
| Respuestas de la API actual | Siempre HTTP 200 con `{ success, message, errors[], data }` | `dashboard/interfaces/Maeic.interface.ts` |
| Carga de PDF | Componente `<file-upload>` (PrimeNG), fijo en PDF y **3 MB**, declarado en `DashboardModule` | `dashboard/components/file-upload/` |
| Interfaz | Layout gov.co v5 y Bootstrap 5.0.2 por CDN, PrimeNG 17.18 (`p-stepper`, `p-dropdown`), SweetAlert2, ngx-toastr | `src/index.html`, `prime-ng/prime-ng.module.ts` |
| Componentes comunes | `general-miga`, `titulo-tramite`, `loader-gov`, `area-servicio`, `linea-avance`, `alert-info` | `shared/`, `main/pages/descripcion/` |
| Validadores comunes | Patrones (`numberPattern`, `emailPattern`…), `onlyNumbers`, `toUpper`, `isValidField`, `getFieldError` | `shared/services/validator.service.ts` |
| Ambientes | Un solo archivo; la URL de la API se cambia a mano comentando líneas. No hay `fileReplacements` | `environments/environments.ts` |

### La validación de entrada, tal como funciona hoy

| Campo | Reglas en Angular | Comportamiento |
|---|---|---|
| NIT (sin dígito de verificación) | Requerido · 5 a 12 caracteres · solo números (`^[0-9]+$`) | `(keypress)` bloquea lo que no sea número |
| Número único de inscripción | Requerido · exactamente 9 caracteres · formato `^IVC\d{6}$` | `(input)` pasa a mayúsculas |
| reCAPTCHA | Requerido | Solo se valida en el navegador; el token no se envía a la API |

Al enviar: `GET /api/validate/inscripcion/{nit}/{inscripcion}`. La API busca un establecimiento con ese NIT, esa inscripción y `status = 'ACTIVO'`. Si existe devuelve `{ success: true, data: { id } }`; si no, `{ success: false }` y el portal muestra «Inscripcion: X no encontrada para el nit Y».

---

## 3. Decisiones que ajustan el PRD

| # | Tema | PRD v2 | En este portal | Por qué |
|---|---|---|---|---|
| 1 | **Acceso** | Código de 6 dígitos al correo y luego token (PRD 4.1) | **Misma pantalla y mismas reglas de hoy**: NIT + inscripción + reCAPTCHA. La API responde con un token de sesión; el ciudadano no ve ningún paso nuevo | Instrucción del proyecto: el acceso debe ser el de los demás trámites |
| 2 | Estructura | Carpeta `src/app/aguas/` con ruta `/aguas` | `AguasModule` (NgModule) con carga diferida bajo `establecimientos/aguas` | El proyecto es de NgModules y el menú vive en `establecimientos` |
| 3 | Errores | Códigos HTTP 401, 403, 404, 409, 422, 429 | Se mantiene el contrato del PRD y **se ajusta el interceptor de errores** solo para las URL de Aguas | El interceptor actual borra el código y el cuerpo; sin eso no se puede abrir el reporte existente (409) ni marcar el campo con error (422) |
| 4 | Firma HMAC | «No depender del HMAC en el navegador» | La firma sigue igual (el interceptor ya firma todo). Lo que protege los datos de Aguas es el **token** | El secreto HMAC viaja en el bundle; sirve de filtro, no de control de acceso |
| 5 | Tamaño del PDF | 5 MB (ajuste `pdf_max_mb`) | `<file-upload>` recibe el tamaño por `@Input`; por defecto sigue en 3 MB | El componente lo tenía fijo |

**Cambio que esto pide al contrato de la API (PRD, sección 7).** Las rutas `POST /aguas/acceso/solicitar` y `POST /aguas/acceso/validar` se reemplazan por una sola:

```
POST {baseUrl}/aguas/acceso
{ "nit": "890201222", "inscripcion": "IVC000123", "recaptcha": "<token del widget>" }

200 → { "data": {
          "token": "…64 caracteres…", "expira_en_minutos": 120, "modulo": "PISCINAS",
          "establecimiento": { "inscripcion": "IVC000123", "nit": "890201222", "razon_social": "…",
                               "direccion": "…", "barrio": "…", "comuna": "…", "actividad": "…" },
          "registro_aguas": { "estado": "SIN_REGISTRO" } } }
404 → NIT e inscripción no coinciden, o el establecimiento no está ACTIVO
403 → { "codigo": "ESTABLECIMIENTO_NO_HABILITADO", "message": "Su actividad económica no corresponde…" }
429 → demasiados intentos
```

**Implementado el 2026-12-16** en el backend (`POST /api/aguas/acceso` y `GET /api/aguas/inscripcion`, con el token en `Authorization: Bearer`) y en el portal (tarjeta, `aguas/validar` y `aguas/inicio`). Falta reflejarlo en el PRD.

**Estado al 2026-12-16.** Hecho: acceso (sección 6), inicio (7.1), registro del vigilado (7.2) y estanques con alta, edición y cierre (7.3), con sus rutas de API (`GET /aguas/catalogos`, `PUT /aguas/inscripcion`, `POST` y `PUT /aguas/estanques`, `POST /aguas/estanques/{id}/cerrar`). Pendiente: calendario (7.4), reporte mensual con PDF (7.5), mover `file-upload` a `SharedModule`, la ubicación del vigilado y el correo de confirmación del registro.

**Por qué un token y no el `id` como en los otros trámites.** Hoy el portal recibe el `id` del establecimiento y lo manda en cada petición; la API confía en ese número. Para Aguas eso permitiría leer o enviar reportes de otro establecimiento cambiando el `id`. Con el token, ninguna ruta de Aguas recibe el `id` desde el navegador. Para el ciudadano la pantalla es idéntica.

Si más adelante la Secretaría exige el código al correo, es una pantalla adicional entre `validar` e `inicio`; no entra en esta entrega.

---

## 4. Tarjeta en el menú

Archivo: `src/app/dashboard/pages/principal/principal.component.html` y `.css`.

1. Cambiar las tres columnas `col-md-4` por `col-lg-3 col-md-6` para que quepan cuatro tarjetas en una fila (dos por fila en tableta, una en celular).
2. Agregar la cuarta tarjeta antes del enlace *Cancelar*:

```html
<div class="col-lg-3 col-md-6 mb-4 mx-xs-2">
  <a class="tarjeta-govco vertical-tarjeta-govco cursor" title="Reporta la calidad del agua" routerLink="./aguas">
    <div class="container-img-tarjeta-govco borderStyle">
      <img class="image-tarjeta-govco aguasImg" alt="Reporte de calidad del agua">
    </div>
    <div class="body-tarjeta-govco tarjeta-texto">
      <span></span>
      <h5>Reporta la calidad del agua</h5>
      <p>Si tu establecimiento tiene piscinas o estructuras similares, registra tus estanques y reporta cada mes los resultados del laboratorio.</p>
    </div>
  </a>
</div>
```

3. En el CSS: `.aguasImg { content: url('./../../../../assets/images/aguas.jpg'); }`
4. Agregar `src/assets/images/aguas.jpg`: ilustración cuadrada de **2000 × 2000 px**, del mismo estilo de las otras tres.

La tarjeta la ve todo el mundo. Quién puede entrar lo decide la API al validar (sección 5). Título y texto son una propuesta: confirmar con la Secretaría.

---

## 5. Rutas y navegación

En `dashboard/dashboard-routing.module.ts`, **antes** de `{ path: '**', redirectTo: '' }`:

```ts
{ path: 'aguas', loadChildren: () => import('../aguas/aguas.module').then(m => m.AguasModule) },
```

Rutas de `AguasModule` (todas bajo `/#/establecimientos/aguas`):

| Ruta | Pantalla | Requiere sesión |
|---|---|---|
| `''` | Redirige a `inicio` si hay sesión, a `validar` si no | — |
| `validar` | NIT + inscripción + reCAPTCHA | No |
| `inicio` | Datos del establecimiento, estado del registro, lista de estanques | Sí |
| `registro` | Datos del vigilado (tipo, ubicación, teléfono, correo) | Sí |
| `estanques/nuevo` · `estanques/:id` | Alta y edición de un estanque; cierre con fecha y motivo | Sí |
| `estanques/:id/reportes` | Calendario del año con el estado de cada mes | Sí |
| `reportes/:id` | Asistente del reporte (editable en `BORRADOR` y `DEVUELTO`; solo lectura en `ENVIADO` y `REVISADO`) | Sí |
| `reportes/:id/enviado` | Confirmación del envío | Sí |

Migas: `Inicio › Concepto Sanitario › Establecimientos › Aguas › …`, con `general-miga` como en las demás pantallas.

**Ojo con `sessionStorage.clear()`.** El menú (`principal.component.ts`) y las pantallas `validar-*` limpian todo el `sessionStorage` al iniciar. Si el ciudadano vuelve al menú, la sesión de Aguas se cierra y debe validar de nuevo. Es el mismo comportamiento de los otros trámites; no hay que cambiarlo, pero las pantallas de Aguas **no** deben llamar `sessionStorage.clear()` salvo `validar` y el cierre de sesión.

---

## 6. Pantalla de validación (`aguas/validar`)

Se construye igual que `validar-visita`: mismo HTML, mismas clases gov.co, mismos mensajes.

| Campo | Reglas (idénticas a las actuales) |
|---|---|
| `nit` | `required`, `minLength(5)`, `maxLength(12)`, `pattern(vs.numberPattern)`, `(keypress)="onlyNumbers($event)"` |
| `inscripcion` | `required`, `minLength(9)`, `maxLength(9)`, formato `^IVC\d{6}$`, `(input)="toUpperCase($event)"` |
| `recaptcha` | `required`, `<re-captcha formControlName="recaptcha" siteKey="{{siteKey}}">` |

Para no copiar el validador una cuarta vez, agregar a `ValidatorsService`:

```ts
public inscripcionPattern: string = '^IVC[0-9]{6}$';
```

y usar `Validators.pattern(this.vs.inscripcionPattern)`. Las tres pantallas existentes se dejan como están.

| Respuesta de `POST /aguas/acceso` | Qué hace el portal |
|---|---|
| 200 | Guarda la sesión (sección 8), SweetAlert «Inscripcion: X validada exitosamente» y navega a `aguas/inicio` |
| 404 | SweetAlert de advertencia «Inscripcion: X no encontrada para el nit Y» y `myForm.reset()` (mismo texto de hoy) |
| 403 `ESTABLECIMIENTO_NO_HABILITADO` | SweetAlert con el `message` de la API. No se reinicia el formulario |
| 429 | «Demasiados intentos. Intenta de nuevo en unos minutos» |
| `modulo = 'CONSUMO'` | Mientras no exista el Módulo 2: mensaje «El reporte de agua para consumo humano estará disponible próximamente» y no se entra |

El token de reCAPTCHA se envía en el cuerpo (hoy no se envía en ningún trámite). Verificarlo en el servidor es decisión del backend.

---

## 7. Pantallas del módulo

Las listas (tipo de vigilado, estructura, uso, desinfectante, fuente, dosificación) y los ajustes (`pdf_max_mb`) salen de `GET /aguas/catalogos`. **Ninguna opción ni parámetro va escrito en el HTML.** El portal no conoce los límites de la norma ni evalúa: eso lo hace el servidor.

### 7.1 Inicio (`aguas/inicio`)

- Encabezado con NIT, inscripción, razón social, dirección y barrio, en el formato de `visita.component.html`.
- Si el registro de aguas no existe: aviso y botón «Completar registro» → `registro`.
- Lista de estanques con estado (activo o cerrado), botón «Reportar» → `estanques/:id/reportes`, «Editar» y «Cerrar».
- Enlace para corregir los datos del establecimiento → `/establecimientos/actualizar` (flujo existente; al entrar allí se cierra la sesión de Aguas).
- `<area-servicio tramite="AGUAS">` con el manual, como en `visita`.

### 7.2 Registro del vigilado (`aguas/registro`) — `GET` y `PUT /aguas/inscripcion`

| Campo | Control | Validación en Angular |
|---|---|---|
| Datos del establecimiento | Solo lectura | — |
| Tipo de vigilado | `<select class="form-select">` | `required` |
| Ubicación (latitud, longitud) | Mapa o dos campos numéricos (pregunta 2) | `required`; el servidor valida que esté dentro del municipio |
| Teléfono del representante | Texto, `onlyNumbers` | Opcional; si se digita, 7 a 10 dígitos |
| Correo para reportes | Texto | Opcional; si se digita, formato de correo y máximo 100. Vacío = el correo del establecimiento |
| Dotación (operador, DEA, botiquín…) | Casillas | Opcional en la fase 1 |

### 7.3 Estanque (`aguas/estanques/nuevo`, `estanques/:id`)

| Campo | Control | Validación en Angular |
|---|---|---|
| Nombre | Texto | `required`, 3 a 100 caracteres. La API responde 422 si ya existe en el establecimiento |
| Tipo de estructura | Lista (catálogo) | `required` |
| Uso | Lista (catálogo) | `required` |
| Área (m²) | Decimal | `required`, mayor que 0, hasta 2 decimales |
| Volumen (m³) | Decimal | Mayor que 0 si se digita |
| Cubierta · Aerosolizada · Climatizada | Sí / No | `required` |
| Desinfectante | Lista (catálogo) | `required` |
| Fuente de agua · Dosificación | Lista (catálogo) | Según catálogo |

Cerrar un estanque pide fecha (no futura) y motivo (obligatorio) en un diálogo. No se borra.

### 7.4 Calendario (`aguas/estanques/:id/reportes`) — `GET /aguas/estanques/{id}/calendario?anio=`

Doce meses del año con su estado: sin reporte, borrador, enviado, devuelto, revisado. Selector de año. Al tocar un mes:

- Con reporte → abre `reportes/:id`.
- Sin reporte y no futuro → `POST /aguas/reportes` y abre el asistente.
- Si la API responde `409 REPORTE_MES_DUPLICADO` → ofrece abrir el `reporte_id` que viene en la respuesta.

Estanque cerrado: el calendario se ve, pero no deja crear reportes.

### 7.5 Reporte (`aguas/reportes/:id`)

Asistente con `p-stepper` (ya está en `PrimeNgModule`), cuatro pasos.

**Paso 1 — Datos de la muestra**

| Campo | Control | Validación en Angular |
|---|---|---|
| Fecha de toma | `<input type="date">` con `max` = hoy | `required`, no futura |
| Hora de toma | `<input type="time">` | `required` para enviar |
| Laboratorio | Texto | 3 a 150 caracteres; `required` para enviar |
| N.° de informe | Texto | Hasta 50; `required` para enviar |
| Código de muestra | Texto | Hasta 50 |
| Fecha de emisión del informe | `<input type="date">` | `required` para enviar; no futura; igual o posterior a la fecha de toma |
| ¿Evento de contaminación fecal? | Sí / No | `required`. Al cambiarlo se vuelve a pedir la lista de parámetros **conservando lo digitado** |
| IRAPI reportado por el laboratorio | Decimal | `required` para enviar; 0 a 100; hasta 2 decimales |
| ISL reportado por el laboratorio | Decimal con signo | −5 a 5; hasta 3 decimales |

**Paso 2 — Resultados.** `FormArray` construido con `GET /aguas/estanques/{id}/parametros?evento_fecal=0|1`. Cada fila usa el componente `campo-resultado` según `tipo_resultado`:

| `tipo_resultado` | Control | Entrega |
|---|---|---|
| `NUMERICO` | Selector `=` / `<` / `>` y campo decimal | `{ codigo, operador, valor }` |
| `NUMERICO O PRESENCIA` | Lo anterior más opción Ausencia / Presencia | `{ codigo, operador, valor }` o `{ codigo, valor_texto }` |
| `CUALITATIVO` | Lista con `opciones` del parámetro | `{ codigo, valor_texto }` |
| `CALCULADO` (ISL) | No se muestra | — |

Validación por fila: obligatorio si `obligatorio`, decimales máximos según `decimales`, valor entre `plausible_min` y `plausible_max`. Cada fila muestra el nombre y la unidad.

**Paso 3 — PDF del laboratorio.** `<file-upload>` con el tamaño de `pdf_max_mb`. Se sube al seleccionarlo (`POST /aguas/reportes/{id}/archivo`), con barra de progreso. Se puede reemplazar mientras el reporte sea editable.

**Paso 4 — Resumen y envío.** Muestra lo digitado. «Guardar borrador» (`PUT /aguas/reportes/{id}`) valida solo formato. «Enviar a la Autoridad Sanitaria» pide confirmación con SweetAlert (como en `visita`), llama `POST /aguas/reportes/{id}/enviar` y navega a `reportes/:id/enviado`.

**Lo que el ciudadano no ve:** la evaluación ni los semáforos. Solo el estado del reporte y, si fue devuelto, las observaciones de la Autoridad (PRD, RN-11).

---

## 8. Archivos nuevos

```
src/app/aguas/
├── aguas.module.ts                  CommonModule, ReactiveFormsModule, RouterModule, SharedModule,
│                                    MainModule (titulo-tramite), PrimeNgModule, RecaptchaModule, RecaptchaFormsModule
├── aguas-routing.module.ts
├── services/
│   ├── aguas-api.service.ts         único punto de llamadas HTTP (usa environments.baseUrl + '/aguas')
│   └── sesion-aguas.service.ts      guarda, lee y borra la sesión
├── guards/
│   ├── sesion-aguas.guard.ts        sin sesión → aguas/validar
│   └── cambios-sin-guardar.guard.ts aviso al salir del reporte con cambios
├── interfaces/                      SesionAguas, EstablecimientoAguas, RegistroAguas, Estanque, Catalogos,
│                                    ParametroFormulario, Reporte, Resultado, MesCalendario, ErrorApi
├── components/
│   ├── campo-resultado/             ControlValueAccessor, un control por tipo_resultado
│   └── estado-reporte/              insignia del estado
├── directives/decimal.directive.ts  acepta coma o punto, bloquea letras, limita decimales
└── pages/
    ├── validar-aguas/  inicio-aguas/  registro-aguas/  estanque-form/
    └── calendario-estanque/  reporte-form/  reporte-enviado/

src/app/interceptors/aguas-auth.interceptors.ts
src/assets/images/aguas.jpg
```

**Sesión.** `SesionAguasService` guarda `{ token, modulo, establecimiento, expira }` cifrado con AES y `environments.SECRET_KEY` en `sessionStorage`, clave `aguasSesion` (misma técnica de `encryptedData`). Nunca `localStorage`.

**Interceptor del token.** Agrega `Authorization: Bearer <token>` a las URL que empiezan por `${baseUrl}/aguas/`, excepto `/aguas/acceso`. Ante un 401 borra la sesión, avisa «Tu sesión venció» y navega a `aguas/validar`.

> Los interceptores se registran en `app.module.ts`, no en `AguasModule`: un interceptor declarado en un módulo de carga diferida no se aplica al `HttpClient` de la aplicación.

**Decimales.** `onlyNumbers` de `ValidatorsService` bloquea la coma y el punto, así que no sirve para los resultados. La directiva `appDecimal` acepta `7,3` o `7.3`, admite signo si se le indica (ISL) y limita los decimales. El valor se envía como número con punto.

**Sin demoras artificiales.** Las pantallas actuales agregan `delay(2000)` o `delay(2500)` a cada petición. En Aguas no: el calendario y el asistente hacen varias llamadas y se sentirían lentos. `loader-gov` solo mientras la petición está en curso.

---

## 9. Archivos existentes que se modifican

| Archivo | Cambio | Afecta lo actual |
|---|---|---|
| `dashboard/pages/principal/principal.component.html` y `.css` | Cuarta tarjeta y columnas `col-lg-3 col-md-6` (sección 4) | Solo el ancho de las tres tarjetas |
| `dashboard/dashboard-routing.module.ts` | Ruta `aguas` con carga diferida | No |
| `dashboard/components/file-upload/` → `shared/components/file-upload/` | Mover el componente a `SharedModule` (declararlo y exportarlo allí, quitarlo de `DashboardModule`) y agregar dos `@Input` | No: `DashboardModule` ya importa `SharedModule` |
| `interceptors/error.interceptors.ts` | Dejar pasar el error original en las URL de Aguas | No |
| `app.module.ts` | Registrar `AguasAuthInterceptor` | No |
| `shared/services/validator.service.ts` | Agregar `inscripcionPattern` | No |
| `prime-ng/prime-ng.module.ts` | Agregar `DialogModule` (cerrar estanque) y `ProgressBarModule` (subida del PDF) | No |

**`file-upload`: los dos `@Input`**

```ts
@Input() maxFileSize: number = 3000000;
@Input() mensajeTamano: string = 'Tamaño maximo permitido 3MB';
```
```html
<p-fileUpload … [maxFileSize]="maxFileSize" [invalidFileSizeMessageSummary]="mensajeTamano">
```

Un componente solo puede declararse en un módulo; por eso se mueve a `SharedModule` en vez de declararlo también en `AguasModule`.

**`error.interceptors.ts`: el cambio**

```ts
catchError((error: HttpErrorResponse) => {
  // Aguas resuelve en pantalla los errores 4xx (401, 403, 404, 409, 422, 429)
  if (req.url.includes('/aguas/') && error.status >= 400 && error.status < 500) {
    return throwError(() => error);
  }
  // …lo que ya existe, sin cambios…
})
```

La condición solo se cumple en las URL de Aguas; para los trámites actuales el interceptor se comporta igual que hoy.

---

## 10. Reglas de la firma HMAC que hay que respetar

El interceptor actual y el middleware `hmac.verify` del backend funcionan así. Las rutas de Aguas van dentro del mismo grupo.

| Tipo de petición | Qué se firma | Cuidado |
|---|---|---|
| `GET`, `DELETE` y `POST` sin cuerpo | Cadena vacía | En un `POST` sin datos enviar `null`: `http.post(url, null)` |
| `POST` / `PUT` con JSON | `JSON.stringify(body)` | Enviar el objeto tal cual; no convertirlo a texto antes |
| `FormData` | Una constante fija | El backend solo la reconoce si es **`POST` y lleva al menos un archivo**. La subida del PDF debe ser `POST` con el archivo en el campo `archivo` |

---

## 11. Manejo de errores de la API de Aguas

| HTTP | `codigo` | Qué hace el portal |
|---|---|---|
| 401 | `TOKEN_INVALIDO` | Cierra la sesión y lleva a `aguas/validar` (interceptor) |
| 403 | `ESTABLECIMIENTO_NO_HABILITADO` | SweetAlert con el mensaje y vuelve al menú |
| 404 | — | Toastr «No encontramos la información solicitada» y vuelve a `aguas/inicio` |
| 409 | `REPORTE_MES_DUPLICADO` | Ofrece abrir el reporte existente (`reporte_id`) |
| 409 | `REPORTE_NO_EDITABLE` | Recarga el reporte en solo lectura |
| 422 | — | Marca cada control con su mensaje (`errors["resultados.3.valor"]` → fila 4) y pone el foco en el primero |
| 429 | — | «Demasiados intentos. Intenta de nuevo en unos minutos» |
| 0 o 5xx | — | Alerta global actual (`alert-notification`) |

---

## 12. Orden de trabajo

Corresponde a la columna *Frontend* de la hoja de ruta (fases 0 a 2).

**Fase 0 — Preparación**
- [ ] Acordar con el backend el cambio de acceso (sección 3) y publicar respuestas de ejemplo.
- [ ] Conseguir la ilustración `aguas.jpg` y confirmar título y texto de la tarjeta.
- [ ] Decidir cómo se captura la ubicación (pregunta 2).

**Fase 1 — Acceso y registro**
- [ ] Cambios de la sección 9 (tarjeta, ruta, `file-upload`, interceptores, `inscripcionPattern`, PrimeNG).
- [ ] `AguasModule`, servicios, guard e interfaces.
- [ ] `validar-aguas`, `inicio-aguas`, `registro-aguas`, `estanque-form` (alta, edición y cierre).

**Fase 2 — Reporte**
- [ ] `calendario-estanque`.
- [ ] Directiva `appDecimal` y componente `campo-resultado`.
- [ ] `reporte-form` con los cuatro pasos, guardar borrador, envío y solo lectura.
- [ ] Subida y reemplazo del PDF con progreso.
- [ ] Errores 409 y 422 de la sección 11; guard de cambios sin guardar.
- [ ] Vista de «devuelto» con las observaciones.

**Antes de publicar**
- [ ] `environments.ts`: dejar `baseUrl` y `urlDocuments` de producción (hoy `baseUrl` apunta a `http://ivc.test/api`).
- [ ] `ng build` y publicar como en las entregas anteriores.
- [ ] Verificar CORS contra la API de producción con las cabeceras `Authorization` y `X-HMAC-SIGNATURE`.

---

## 13. Cómo saber que quedó bien

| # | Prueba | Resultado esperado |
|---|---|---|
| 1 | Menú en escritorio, tableta y celular | Cuatro tarjetas alineadas; las tres anteriores siguen abriendo su trámite |
| 2 | Validar con NIT e inscripción de un establecimiento de USO RECREATIVO | Entra a `aguas/inicio` |
| 3 | Validar con una inscripción que no corresponde al NIT | Mismo mensaje «no encontrada» de los otros trámites |
| 4 | Validar con un establecimiento de otro sector | Mensaje de no habilitado; no entra |
| 5 | Abrir `/#/establecimientos/aguas/inicio` sin validar | Redirige a `aguas/validar` |
| 6 | Registrar dos estanques y cerrar uno | Lista actualizada; el cerrado no deja reportar |
| 7 | Digitar el informe de referencia (piscina con cloro, 15 parámetros), adjuntar el PDF y enviar | Reporte `ENVIADO`, solo lectura |
| 8 | Intentar otro reporte del mismo estanque y mes | Abre el reporte existente |
| 9 | Digitar `7,3` y `7.3` en pH | Ambos se aceptan y se envían como `7.3` |
| 10 | Adjuntar un archivo que no es PDF o que pasa el tamaño | Se rechaza antes de subir |
| 11 | Dejar vencer la sesión y guardar | Vuelve a `aguas/validar` con el aviso |
| 12 | Solicitar una visita y actualizar un establecimiento después de los cambios | Funcionan igual que antes (carga de PDF incluida) |

---

## 14. Preguntas abiertas

1. ~~**Acceso:**~~ **Decidido el 2026-12-16:** por ahora sin código al correo; se entra con NIT + inscripción + reCAPTCHA. Falta actualizar las secciones 4.1, 7 y 9 del PRD.
2. **Ubicación del vigilado:** ¿mapa (habría que agregar una librería como Leaflet, que hoy no está en el proyecto) o dos campos de latitud y longitud con botón «usar mi ubicación»?
3. ~~**Tarjeta:**~~ **Decidido el 2026-12-16:** título «Reporta la calidad del agua» y el texto de la sección 4. Falta conseguir la ilustración `aguas.jpg`.
4. **Establecimientos de USO PARA CONSUMO HUMANO:** mientras no exista el Módulo 2, ¿mensaje de «próximamente» (propuesto) o no dejarlos pasar de la validación?
5. **reCAPTCHA:** ¿el backend va a verificar el token? Hoy ningún trámite lo envía.
6. **Manual del usuario:** URL del manual de Aguas para `<area-servicio>`.
