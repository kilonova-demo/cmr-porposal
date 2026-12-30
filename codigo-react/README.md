# CRM Corficolombiana · Maqueta

Maqueta funcional con datos ficticios para la mesa técnica del CRM. Vite 5, React 18, TypeScript estricto y Ant Design 5. Es una demostración: no hay servidor, integraciones ni autenticación reales.

```powershell
npm ci
```

```powershell
npm run dev
```

Abre en http://localhost:5192. Antes de presentar, recargue la página.

## Cómo se presenta
- **Guía** (barra superior): seis escenas y un cierre, 45 minutos. «Preparar desde aquí» reinicia los datos y deja hecho lo anterior a la escena.
- **Reloj simulado:** empieza el 7 de enero de 2027. Al adelantarlo, el CRM avisa, escala lo vencido y recibe las decisiones de Riesgos.
- **Ocultar la barra:** botón «Ocultar». Alt+D la muestra de nuevo.
- **Doble factor:** el código simulado aparece en la misma pantalla.
- Los datos viven en la pestaña del navegador. Cerrarla los borra.

## Dónde está cada cosa
| Carpeta | Contenido |
|---|---|
| `src/dominio/datos.ts` | Datos ficticios, flujo base y lista simulada |
| `src/dominio/formulario.ts` | Campos y documentos por tipo de cliente |
| `src/dominio/reglas.ts` | Validaciones, severidad, tiempos, pendientes y calidad del dato |
| `src/dominio/acciones.ts` | Todo lo que cambia datos. Es el punto que reemplazaría una API |
| `src/dominio/metas.ts` | Cálculo del avance de las metas |
| `src/dominio/escenas.ts` | Guion de la demostración |
| `src/estado/tienda.ts` | Estado y sesión |
| `src/paginas/` | Una página por módulo, y el portal del cliente |

## Supuestos por validar con Corficolombiana
- Campos del formulario y lista de documentos (falta contrastarlos con el formulario vigente).
- Criterios de severidad SARLAFT y quién aprueba cada una.
- Tiempos de cada tramo y de las PQR. Se cuentan en horas corridas, sin horario hábil ni festivos.
- Valor de las metas por perfil, etapas del embudo y permisos.
- Precio especial: Gerencia aprueba la solicitud y Tesorería informa el precio. El CRM nunca lo fija (sección de precios del anexo).

## Aspecto visual
- Los colores, sombras y radios están en `src/tema/global.css`. El bloque «Marca» concentra lo que cambia por cliente.
- `src/tema/controles.css` ajusta los componentes de Ant Design.
- Las tipografías van incluidas en el proyecto. No necesitan conexión.
