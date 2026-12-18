# Guía para tomar las fotos de los productos

Cómo fotografiar un producto para que el panel le quite el fondo bien («Quita el fondo», requerimientos v2.12, sección 21 punto 21). El panel quita **un fondo de un solo color** que toca los bordes de la foto; todo lo que no se parece al fondo, o no está conectado con los bordes, se queda.

## Lo que necesitas

- **Un fondo mate de un solo color**: cartulina, tela sin brillo o una pared lisa. Sin arrugas, sin dobleces ni costuras a la vista. Si es tela, estírala o plánchala.
- **Luz pareja**: cerca de una ventana con luz de día indirecta (sin sol directo) o dos lámparas, una a cada lado. Evita una sola lámpara de frente: deja sombras duras.
- El celular basta. Limpia el lente.

## Qué color de fondo usar

La regla: **el fondo no debe parecerse al producto**, sobre todo en los bordes del producto.

| Producto                                                 | Fondo recomendado     | Evita              |
| -------------------------------------------------------- | --------------------- | ------------------ |
| Negro, gris oscuro o cromado (escapes, asientos, cascos) | Blanco o verde        | Negro, gris        |
| Blanco, plateado o gris claro (botellas, cascos blancos) | Verde o azul          | Blanco, gris claro |
| Rojo, naranja, amarillo                                  | Azul o blanco         | Rojo, naranja      |
| Verde                                                    | Azul o blanco         | Verde              |
| Azul                                                     | Verde o blanco        | Azul, celeste      |
| De muchos colores                                        | El que menos aparezca | —                  |

Con dos fondos (uno blanco y uno verde) cubres casi todo el inventario.

## Cómo colocar el producto

1. **Sepáralo del fondo**: déjalo a 20 o 30 cm de la pared o del fondo de atrás, para que no le caiga sombra encima y no se mezclen los colores.
2. Que el fondo **llene toda la foto**: los cuatro bordes de la foto deben ser fondo (sin mesa, piso, paredes ni objetos). El panel mira los bordes para saber cuál es el fondo.
3. Que el producto **no toque los bordes de la foto**: deja un margen alrededor.
4. Toma la foto **de frente o un poco desde arriba**, con el producto entero y nítido.
5. **No agregues logos ni textos a la foto**: el sitio ya muestra la marca. Un logo impreso en la foto no se quita (no está conectado con el fondo) y queda flotando debajo del producto. Las fotos actuales traen el logo CANOS impreso: para quitarles el fondo, hay que tomarlas de nuevo sin él.

## En el panel

1. Elige, arrastra, toma o pega la foto. Se abre **«Quita el fondo»** y te dice el color que detectó («Fondo detectado: verde»).
2. Revisa la vista previa sobre **cuadros** y sobre el fondo de la **tarjeta**. Usa **«Antes»** para comparar.
3. Ajusta si hace falta:
   - **Tolerancia**: súbela si quedan restos del fondo; bájala si se lleva parte del producto.
   - **Quitar también una zona (toca)**: para el fondo que se ve por un hueco del producto (el centro de un disco, el arco de un manubrio). Toca la zona; **Deshacer** si te equivocas.
   - **Cambiar color (toca el fondo)**: si el color detectado no es el del fondo.
   - **Quitar sombras**: para sombras suaves sobre un fondo claro. Revisa que no se lleve partes grises del producto.
4. **Continuar** y encuadra como siempre. La foto se guarda sin fondo.

## Cuando no se puede

- **El producto tiene el mismo color que el fondo y toca el borde**, o el fondo tiene dibujos, arrugas o mucha diferencia de luz: usa **«Mantener el fondo»** (la foto se guarda como está) o tómala de nuevo con otro fondo.
- **Productos muy brillantes** (cromados) reflejan el fondo: usa un fondo blanco y luz difusa, y revisa el contorno.
- **Productos con partes transparentes** (visores, botellas claras): el fondo se verá a través de ellas; en ese caso es mejor mantener el fondo.
- Si el resultado no convence, «Mantener el fondo» siempre está disponible. Las fotos con fondo se ven igual que hoy.

## Si hay que retirar una foto de inmediato

Al reemplazar o quitar una foto en el panel, o al eliminar el producto, la foto se borra del almacenamiento y el sitio deja de mostrarla. Pero, para que cargue rápido, Cloudflare guarda una copia en su caché: **quien tenga la dirección exacta de la foto vieja puede seguir viéndola** hasta que esa copia se purgue (puede durar meses). Ningún visitante llega a ella desde el sitio, porque cada foto nueva tiene un nombre nuevo.

Si una foto debe desaparecer ya (por ejemplo, sale una persona sin su permiso o un dato que no debía verse):

1. Antes de quitarla, copia su dirección: en el panel, abre el producto, haz clic derecho sobre la foto y elige «Copiar dirección de imagen». Es parecida a `https://img.motorepuestoscanos.com/products/…/….webp`.
2. Quita o reemplaza la foto en el panel y guarda.
3. En Cloudflare, entra al dominio **motorepuestoscanos.com** → **Caching** → **Configuration** → **Purge Cache** → **Custom Purge**.
4. Elige purgar por **URL** y pega **dos** direcciones: la de la foto y la de su miniatura, que es la misma con `-400` antes de la extensión (`….webp` → `…-400.webp`).
5. Confirma con **Purge**. En unos segundos las dos direcciones dejan de responder.
