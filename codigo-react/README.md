# Korvus CRM · Corficolombiana · Maqueta

Maqueta funcional con datos ficticios para la mesa técnica del CRM. Vite 5, React 18, TypeScript estricto y Ant Design 5. Es una demostración: no hay servidor, integraciones ni autenticación reales.

```powershell
npm ci
```

```powershell
npm run dev
```

Abre en http://localhost:5192. Antes de presentar, recargue la página.

## Cómo se presenta

- **Guía** (barra superior): ocho escenas, 46 minutos. «Preparar desde aquí» reinicia los datos y deja hecho lo anterior a la escena.
- **Reloj simulado:** empieza el 7 de enero de 2027. Al adelantarlo, el CRM avisa, escala lo vencido y recibe las decisiones de Riesgos.
- **Ocultar la barra:** botón «Ocultar». Alt+D la muestra de nuevo.
- **Doble factor:** se elige correo o SMS. El código simulado aparece en la misma pantalla.
- **Tema oscuro e inglés:** en el menú de la persona, arriba a la derecha. En el ingreso y en el portal, en el botón de ajustes.
- **Menú lateral:** el botón junto al buscador lo contrae y deja solo los iconos.
- **Ícono de pregunta:** señala dónde va una API y qué información pasa.
- **Agentes:** se activan o desactivan en cada paso, en Flujos › Diseñador. Su informe es simulado.
- Los datos viven en la pestaña del navegador. Cerrarla los borra. El tema, el idioma y el menú se recuerdan en el navegador.

## Cómo está construida

Vite 5, React 18, TypeScript estricto, Ant Design 5, react-router-dom 6 y TanStack Query 5.

| Carpeta                  | Contenido                                                                               |
| ------------------------ | --------------------------------------------------------------------------------------- |
| `src/app/router.tsx`     | Rutas, todas dentro de `MainLayout`                                                     |
| `src/providers/`         | Contextos: consultas, preferencias, tema y sesión                                       |
| `src/layouts/`           | `MainLayout` (datos y barra de la demostración) y `CrmLayout` (menú, buscador y avisos) |
| `src/theme/tokens.ts`    | Tokens de diseño. El bloque «Marca» concentra lo que cambia por cliente                 |
| `src/theme/antdTheme.ts` | Ajustes de los componentes de Ant Design                                                |
| `src/services/crmApi.ts` | Única puerta hacia los datos. Aquí se conecta el backend                                |
| `src/services/mock/`     | Servidor simulado y archivos cargados en la pestaña                                     |
| `src/hooks/useCrm.ts`    | Consultas (`useQuery`) y acciones (`useMutation`)                                       |
| `src/domain/`            | Reglas, datos ficticios, formulario, guion y contrato OpenAPI de ejemplo                |
| `src/components/`        | Componentes compartidos                                                                 |
| `src/pages/`             | Una página por módulo, y el portal del cliente                                          |

Reglas: cada componente tiene su CSS con clases BEM al lado, sin la propiedad `style`. Las páginas no llaman al servidor: usan `useEstado()` para leer y `await ejecutar('accion', ...datos)` para cambiar.

Pendiente al conectar el backend: hoy una sola consulta trae todos los datos. Conviene separarla por recurso, con paginación.

## Tema oscuro e inglés

- `src/theme/tokens.ts` tiene los colores de los dos temas. Los ajustes propios del oscuro están en `src/theme/oscuro.css`. Al imprimir se usa siempre el claro.
- La interfaz se escribe en español. En inglés, `src/i18n/idioma.ts` traduce lo que se ve con el diccionario `src/i18n/en.ts`. Un texto que no esté en el diccionario sale en español: al agregar o cambiar uno, agregue su línea.
- También se traducen las búsquedas y los archivos CSV. No se traducen nombres, montos, números de trámite ni los identificadores de la API.
- Con `?lang=en` en la dirección, abre en inglés.
- Es una solución para la maqueta. En el producto se reemplaza por archivos de recursos.

## Bandeja

Reúne lo que cada perfil tiene por hacer. Tiene tipologías con su cuenta, filtros, agrupación y acciones en grupo sobre todas las páginas.

- Las reglas están en `pendientes` (`src/domain/reglas.ts`) y `resolverGrupo` (`src/domain/acciones.ts`). Los textos, en `src/domain/bandeja.ts`.
- Cada tarea trae las acciones que admite en grupo, según los permisos del rol. Severidad, coincidencias en listas y cupos se deciden una a una.
- Cada tarea queda en la auditoría por separado.
- `src/domain/volumen.ts` agrega 50 clientes ficticios con trámites, casos, alertas y solicitudes.

## Roles y permisos (RBAC)

La persona recibe un rol y el rol trae los permisos: ver, crear, editar, aprobar o exportar en cada módulo. El alcance limita la entidad y los datos sensibles. Se configura en Administración › Roles y permisos. Los controles son de pantalla: no hay servidor que los haga cumplir.

## Supuestos por validar con Corficolombiana

- Campos del formulario y lista de documentos (falta contrastarlos con el formulario vigente).
- Criterios de severidad SARLAFT y quién aprueba cada una.
- Tiempos de cada tramo y de las PQR. Se cuentan en horas corridas, sin horario hábil ni festivos.
- Valor de las metas por perfil, etapas del embudo y permisos.
- Límite de 50 prospectos por persona del equipo comercial.
- Límite de uso de la API (600 solicitudes por minuto) y nombres de sus operaciones.
- La marca es Korvus. El símbolo está en `src/components/Korvus/`: tres cintas suaves alrededor de un anillo, con los azules de Kilonova y un naranja cálido.
- Precio especial: Gerencia aprueba la solicitud y Tesorería informa el precio. El CRM nunca lo fija (sección de precios del anexo).

## Aspecto visual

- Los colores, sombras y radios están en `src/theme/tokens.ts`. El bloque «Marca» concentra lo que cambia por cliente.
- `src/theme/controles.css` ajusta los componentes de Ant Design.
- Las tipografías van incluidas en el proyecto. No necesitan conexión.
