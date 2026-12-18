# Web Bungy System

Web estática: HTML, CSS y JavaScript, sin instalar nada ni compilar.

- **Verla:** doble clic en `index.html`.
- **Publicarla:** subir la carpeta entera al hosting, salvo `img/originales/`.

---

## Qué hay en cada carpeta

| Dónde | Qué es |
|---|---|
| `index.html` | Todo el contenido y **todos los textos** de la web, sección por sección |
| `legal.html` | Aviso legal, privacidad y cookies |
| `css/` | El diseño: un archivo por sección, numerados por orden de carga |
| `js/paginas.js` | El pase de páginas y la cuerda de navegación de abajo |
| `js/pantalla-completa.js` | Botón de pantalla completa de la cabecera (solo móviles/tablets que lo permiten) |
| `js/medidas.js` | `medir()` y `punto()`: posiciones correctas aunque la web esté girada (úsalas en vez de `getBoundingClientRect`) |
| `js/secciones/` | Lo que se mueve en cada sección: un archivo por sección |
| `js/efectos/` | `tinta.js` (tinta roja de BUNGY y del correo) y `grano.js` (grano del fondo) |
| `js/libs/` | Librería del 3D (Three.js). No se toca |
| `fuentes/` | Las letras de la web. No se toca |
| `img/` | Fotos de la web. `img/originales/` son las PNG grandes (no se suben) |
| `PROMPTS_IMAGENES.md` | Cómo se hicieron las fotos con ChatGPT, con nombre y tamaño de cada una |

## Cómo funciona

1. **Cada sección ocupa una pantalla.** Un gesto (rueda, flecha, deslizar o clic en la cuerda) pasa a la siguiente. Lo hace `js/paginas.js`.
2. **Al llegar a una sección**, `paginas.js` lanza el aviso `bs:page`. Los archivos de `js/secciones/` lo escuchan para arrancar sus animaciones.
3. **En móviles y tablets** se ve siempre la web horizontal. Si el móvil está en vertical, la web se dibuja girada 90° (`css/19-movil-girado.css`): se coge el móvil de lado y se ve bien aunque tenga bloqueado el giro automático. Por eso en el CSS se usa `var(--vw)` / `var(--vh)` en vez de `vw` / `vh`. Los ajustes de pantallas pequeñas están en `css/90-movil.css` (la versión vertical con puntos a la derecha solo sale ya en ventanas de ordenador muy estrechas).
4. **Medidas:** todo se mide en `--u`, para que la página quepa entera en cualquier pantalla como una diapositiva. El diseño base es 1920 × 1080.

---

## Cambios habituales

| Quiero cambiar… | Dónde |
|---|---|
| Un texto | `index.html` (busca el texto) |
| Los colores o las letras | `css/01-base.css`, al principio (`--red`, `--black`…) |
| Una foto | Sustituir el archivo en `img/` con el mismo nombre (JPG, mismo tamaño) |
| Email, teléfonos o dirección | `index.html` (sección Contacto) **y** `legal.html` |
| El año de fundación | `js/secciones/empresa.js` (`FOUNDED`) |
| Añadir un cliente | `<li data-b="nombre">Nombre</li>` en su grupo de `index.html` y su estampado en `css/16-clientes.css`. Sin estampado también funciona |
| Lo que se balancea el material | `js/secciones/material.js` (`PUSH`, `MAX_ANGLE`, `DAMPING`) |
| La velocidad de los créditos | `js/secciones/clientes.js` (`SPEED`) |
| El movimiento del 3D | `js/secciones/ingenieria-3d.js` (`KEYS`: las posturas y sus tiempos) |

**Cada sección, sus dos archivos:**

| Sección | Diseño | Movimiento |
|---|---|---|
| Inicio | `css/10-inicio.css` | `js/efectos/tinta.js` |
| Empresa | `css/11-empresa.css` | `js/secciones/empresa.js` |
| Ingeniería | `css/12-ingenieria.css` | `js/secciones/ingenieria.js` (medidor) y `js/secciones/ingenieria-3d.js` |
| Servicios | `css/13-servicios.css` | `js/secciones/servicios.js` |
| Seguridad | `css/14-seguridad.css` | `js/secciones/seguridad.js` |
| Material | `css/15-material.css` | `js/secciones/material.js` |
| Clientes | `css/16-clientes.css` | `js/secciones/clientes.js` |
| Contacto | `css/17-contacto.css` | `js/secciones/contacto.js` y `js/efectos/tinta.js` (el correo) |

## Para no romper nada

- **Al publicar un cambio**, sube el número `?v=...` de los `<link>` y `<script>` de `index.html` y `legal.html`. Si no, los móviles siguen mostrando la versión vieja guardada durante un rato.
- **No cambies el orden** de los `<link>` y `<script>` de `index.html`:
  - El CSS de móvil tiene que ir el último.
  - Las secciones tienen que cargarse antes que `paginas.js`.
- **No cambies los `id` ni las clases** que usan los archivos JS (por ejemplo `id="years"` o `class="timeline"`). Si un JS deja de funcionar, mira qué busca con `getElementById` o `querySelector`.
- **No añadas nada que cargue de otros servidores:** Google Fonts, Analytics, vídeos o mapas incrustados… Ahora la web no usa cookies ni envía datos a terceros, y por eso no necesita aviso de cookies. Si se añade algo así, hace falta un aviso que pida permiso antes, y actualizar `legal.html`.
- **Al abrir con doble clic,** el 3D se carga de internet (el navegador no deja usar la copia local en ese modo). En el servidor usa la copia de `js/libs/`.
- **Para probar el móvil:** en el navegador, F12 y luego el icono del móvil.

---

## Antes de publicar la web definitiva

Esta es una versión de revisión, oculta a los buscadores. Al publicarla de verdad:
- Borra `robots.txt`.
- Quita la línea `<meta name="robots" …>` de `index.html`.
- En `index.html`, cambia las direcciones `og:url` y `og:image` al dominio nuevo (son la vista previa al compartir el enlace).
- Si cambia la portada, rehaz `img/compartir.jpg` (captura de 1200 × 630 de la portada, sin la cuerda).

## Pendiente con el cliente

- **`legal.html`:**
  - Faltan el CIF y los datos del Registro Mercantil: busca «PENDIENTE».
  - Es un texto estándar: conviene que lo revise su gestoría.
- **Material técnico:** confirmar si venden material o solo es el que usan, y qué marcas enseñar.
- **Textos:**
  - Salen de su web antigua, con tildes y erratas corregidas.
  - Son nuestros "Material" y "100 % máquinas propias".
  - Si tienen certificaciones (EN, ISO…), se pueden añadir en Seguridad.
- **WhatsApp:** hay botón en los dos teléfonos. Confirmar qué números tienen WhatsApp y quitar el que no.
- **3D de Ingeniería:** es un modelo genérico, no su máquina real. Confirmar que se puede enseñar así.
- **Datos de ingeniería:** ahora solo están los de su web (motores de 100 a 1.000 kg y truss de 40 y 52 cm). Pedir cargas máximas, número de máquinas, etc.
- **Clientes:**
  - La lista sale de su web antigua: quitar los que ya no proceda nombrar.
  - Los estampados evocan sus colores, pero no copian logos.
- **Dominio:** su certificado HTTPS actual no corresponde a bungysystem.com. Hay que arreglarlo al migrar.
