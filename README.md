# Korvus, CRM para Corficolombiana

Propuesta de CRM con tecnología de Kilonova.

| Carpeta | Contenido |
|---|---|
| `/` (raíz) | Maqueta del CRM, ya compilada |
| `presentacion/` | Presentación para el cliente, 18 diapositivas |
| `codigo-react/` | Código fuente de la maqueta (Vite, React 18, TypeScript, Ant Design 5 y TanStack Query) |

La maqueta usa datos ficticios. No tiene servidor, integraciones ni autenticación reales.

## Publicar la página

En **Settings › Pages**, elija **Deploy from a branch**, la rama `main` y la carpeta `/ (root)`. La maqueta abre en la raíz y la presentación en `/presentacion/`.

## Usar la presentación

Las flechas cambian de diapositiva y la tecla F la pone en pantalla completa. Para guardarla en PDF, use la opción Imprimir del navegador.

## Cambiar la maqueta

```powershell
cd codigo-react
npm ci
npm run dev
```

`npm run build` genera `codigo-react/dist`. Copie su contenido a la raíz para actualizar la página.
