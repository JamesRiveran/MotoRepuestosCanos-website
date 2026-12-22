# Clasificación de las etiquetas para el filtro «Marca o modelo» (propuesta para la v2.19)

**Para que el negocio la confirme.** Preparada el 20 de diciembre de 2026 a partir de la base (consulta
de solo lectura): las **87 etiquetas que están en productos visibles**. No se cambió nada.

Qué significa cada tipo (v2.19, opción 1 aprobada por el usuario el 20-dic; prevista como v2.17,
pasó a v2.19 porque la v2.17 fue el botón «Volver» y la v2.18 las redes con destello):

- **marca_modelo:** aparece en el filtro «Marca o modelo» y en las sugerencias de la lupa.
- **otra:** no aparece en el filtro ni en las sugerencias, pero **sigue sirviendo para buscar** (la
  búsqueda del catálogo encuentra productos por cualquier etiqueta).
- **dudosa:** no sé qué es; el negocio decide si es marca o modelo.

Resumen de la propuesta: **17 marca_modelo**, **13 dudosas** y **57 otras**.

Cómo confirmarla: cambiar la columna «Propuesta» donde no esté de acuerdo (o escribir al lado) y
resolver las dudosas. Las 2 etiquetas sin uso («pink» y «rosa») y las del seed (solo en los 20
productos de demostración, ocultos) no están en la lista.

| Etiqueta     | Productos visibles | Propuesta    | Nota                                                   |
| ------------ | ------------------ | ------------ | ------------------------------------------------------ |
| zs           | 8                  | marca_modelo | Zongshen (marca y modelos ZS)                          |
| crf          | 3                  | marca_modelo | Honda CRF                                              |
| xr           | 3                  | marca_modelo | Honda XR                                               |
| lx           | 2                  | marca_modelo | Modelo LX (ver LX200)                                  |
| protork      | 2                  | marca_modelo | Marca de repuestos                                     |
| xr150        | 2                  | marca_modelo | Honda XR150                                            |
| amsoil       | 1                  | marca_modelo | Marca de aceite                                        |
| AX100        | 1                  | marca_modelo | Suzuki AX100                                           |
| cepsa        | 1                  | marca_modelo | Marca de aceite                                        |
| dt           | 1                  | marca_modelo | Yamaha DT                                              |
| LX200        | 1                  | marca_modelo | Modelo LX200                                           |
| maxoil       | 1                  | marca_modelo | Marca de aceite                                        |
| MOTUL        | 1                  | marca_modelo | Marca de aceite                                        |
| serpento     | 1                  | marca_modelo | Marca de motos                                         |
| SUZUKI       | 1                  | marca_modelo | Marca                                                  |
| VINI         | 1                  | marca_modelo | Marca de repuestos                                     |
| yamaha       | 1                  | marca_modelo | Marca                                                  |
| nano         | 8                  | dudosa       | ¿Modelo de moto? También está «asiento nano»           |
| gp79         | 4                  | dudosa       | ¿Modelo o código de pieza?                             |
| core         | 2                  | dudosa       | ¿Marca o parte de un nombre?                           |
| power        | 2                  | dudosa       | ¿Marca o palabra suelta?                               |
| 510          | 1                  | dudosa       | ¿Modelo o medida?                                      |
| atomic       | 1                  | dudosa       | ¿Marca?                                                |
| bravo        | 1                  | dudosa       | ¿Modelo de moto?                                       |
| dtk          | 1                  | dudosa       | ¿Modelo?                                               |
| formula      | 1                  | dudosa       | ¿Marca o palabra suelta?                               |
| freedom      | 1                  | dudosa       | ¿Modelo o marca?                                       |
| max          | 1                  | dudosa       | ¿Modelo o palabra suelta?                              |
| rr           | 1                  | dudosa       | ¿Modelo (p. ej. «RR»)?                                 |
| taypan       | 1                  | dudosa       | ¿Marca?                                                |
| terminal     | 10                 | otra         |                                                        |
| mufla        | 8                  | otra         |                                                        |
| aceite       | 5                  | otra         |                                                        |
| roncador     | 4                  | otra         |                                                        |
| 2t           | 3                  | otra         | Igual a «dos tiempos»                                  |
| adaptable    | 3                  | otra         |                                                        |
| asiento      | 3                  | otra         |                                                        |
| escape       | 3                  | otra         |                                                        |
| full         | 3                  | otra         |                                                        |
| mezcla       | 3                  | otra         |                                                        |
| system       | 3                  | otra         |                                                        |
| azul         | 2                  | otra         |                                                        |
| bicimoto     | 2                  | otra         |                                                        |
| dos tiempos  | 2                  | otra         |                                                        |
| gasoasistida | 2                  | otra         |                                                        |
| oil          | 2                  | otra         | Igual a «aceite»                                       |
| rojo         | 2                  | otra         |                                                        |
| sillin       | 2                  | otra         |                                                        |
| 150          | 1                  | otra         |                                                        |
| 175          | 1                  | otra         |                                                        |
| 20           | 1                  | otra         |                                                        |
| 20 50        | 1                  | otra         | Viscosidad de aceite (como «20W50» del seed)           |
| 200          | 1                  | otra         |                                                        |
| 20w          | 1                  | otra         |                                                        |
| 320mm        | 1                  | otra         |                                                        |
| 4 tiempos    | 1                  | otra         |                                                        |
| 45l          | 1                  | otra         |                                                        |
| 4tiempos     | 1                  | otra         | Repetida con «4 tiempos»                               |
| 50           | 1                  | otra         |                                                        |
| asiento nano | 1                  | otra         | Combina tipo de pieza y modelo: quizá baste con «nano» |
| baul         | 1                  | otra         |                                                        |
| cajon        | 1                  | otra         |                                                        |
| codo         | 1                  | otra         |                                                        |
| colombia     | 1                  | otra         |                                                        |
| combustible  | 1                  | otra         |                                                        |
| cono         | 1                  | otra         |                                                        |
| disco        | 1                  | otra         |                                                        |
| Embudo       | 1                  | otra         |                                                        |
| frenada      | 1                  | otra         |                                                        |
| freno        | 1                  | otra         |                                                        |
| fresa        | 1                  | otra         |                                                        |
| gasolina     | 1                  | otra         |                                                        |
| grande       | 1                  | otra         |                                                        |
| maletero     | 1                  | otra         |                                                        |
| montañera    | 1                  | otra         |                                                        |
| moto         | 1                  | otra         |                                                        |
| mufla crf    | 1                  | otra         | Combina tipo de pieza y modelo: quizá baste con «crf»  |
| negro        | 1                  | otra         |                                                        |
| olor         | 1                  | otra         |                                                        |
| parrilla     | 1                  | otra         |                                                        |
| PISTERO      | 1                  | otra         | Tipo de casco (ya es subcategoría de Cascos)           |
| silenciador  | 1                  | otra         |                                                        |
| silvadora    | 1                  | otra         |                                                        |
| sintetico    | 1                  | otra         |                                                        |
| tanque       | 1                  | otra         |                                                        |
| tiempos      | 1                  | otra         |                                                        |
| universal    | 1                  | otra         |                                                        |
