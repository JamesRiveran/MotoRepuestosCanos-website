/**
 * Clasificación por palabras clave del nombre, portada del clasificador original
 * (`docs/datos/clasificador/clasificar.py`) al árbol actual de la base. Las reglas se prueban en
 * orden y gana la primera; lo que no coincide va a «Otros repuestos» para revisión manual.
 */
import { helmetCategory, isHelmetAccessory, isHelmetName } from './helmets.ts';
import { normalizeText } from './normalize.ts';

export const OTHER_PARTS = 'otros-repuestos';

const RULES: ReadonlyArray<readonly [RegExp, string]> = [
  // Equipo del motociclista (los cascos y sus visores se resuelven antes, en helmets.ts)
  [/^GUANTE/, 'equipo-del-motociclista--guantes'],
  [
    /^JACKET|^CHAQUETA|^CHALECO|^PANTALON|^CAMISA|^SUETER|^BUZO|^HOODIE/,
    'equipo-del-motociclista--chaquetas-y-ropa',
  ],
  [/^CAPA\b|IMPERMEABLE|^POLAINA|^CUBRE ?ZAPATO/, 'equipo-del-motociclista--ropa-para-lluvia'],
  [/^BOTA|^ZAPATO/, 'equipo-del-motociclista--botas'],
  [
    /RODILLERA|CODERA|PECHERA|^PROTECTOR (DE )?(RODILLA|CODO|PECHO|ESPALDA|CUELLO)|^CUELLERA|^PASAMONTA|^BALACLAVA|^MASCARA|^LENTE/,
    'equipo-del-motociclista--protecciones-y-complementos',
  ],
  [/^BOLSO|^MOCHILA|^CANGURO|PIERNERA|^MALETIN/, 'equipo-del-motociclista--bolsos-y-mochilas'],
  // Lubricantes y químicos
  [
    /^ACEITE|LUBRICANTE|^GRASA|^REFRIGERANTE|^LIQUIDO|^ADITIVO|^LIMPIA|^DESENGRASANTE|^SILICON|^SELLADOR|^PILOT\b|^SPRAY|^ABRILLANTADOR|^CERA\b|^PEGAMENTO|^LOCTITE|^SHAMPOO|^PINTURA|^SLIME|^PARCHE|CAJA PARCHE/,
    'lubricantes-y-quimicos',
  ],
  // Filtros
  [/^FILTRO|DEPURADOR/, 'motor--filtros'],
  [/^SET MANILLA/, 'controles-y-manubrio--manillas'],
  // Frenos
  [/^PASTILLA|^ZAPATA|^BANDA(S)? (DE )?FRENO|^BANDAS?\b/, 'frenos--pastillas-y-zapatas'],
  [/^DISCO (DE )?FRENO|^DISCO (DEL|TRAS|DELANTERO|TRASERO)/, 'frenos--discos-de-freno'],
  [
    /^CALIPER|^BOMBA (DE )?FRENO|^MORDAZA|^PISTON (DE )?CALIPER|KIT CALIPER|^RECIPIENTE|^MANGUERA (DE )?FRENO|^LEVA (DE )?FRENO|^VARILLA (DE )?FRENO|^PEDAL (DE )?FRENO/,
    'frenos--calipers-bombas-y-mandos',
  ],
  // Transmisión
  [/^CADENA/, 'transmision--cadenas'],
  [
    /^PINON|^PINONES|^SET (DE )?PINON|^KIT (DE )?ARRASTRE|^KIT TRANSMISION|^SPROCKET|^CORONA|^PORTA PINON|^HULE PORTA PINON|^COMPENSADOR|^TENSOR CADENA (TRACCION|UNIVERSAL)|^GUIA CADENA|^DESLIZADOR|^PATIN/,
    'transmision--pinones-y-kits-de-arrastre',
  ],
  [
    /^CAJA (DE )?CAMBIOS|^HORQUILLA|^SELECTOR|^EJE (DE )?CAMBIOS|^TAMBOR/,
    'transmision--caja-de-cambios',
  ],
  [
    /^(SET |KIT )?(DE )?(DISCOS?|PATINADORES|RESORTES?|PRENSA|CANASTA|LEVA|TAPA)? ?(DE )?CLUTCH|^(SET |KIT )?(DE )?DISCOS? (DE )?CLUTCH|^EMBRAGUE|^CENTRIFUGO|^CAMPANA|^MANZANA/,
    'transmision--clutch',
  ],
  // Motor
  [
    /^KIT (DE )?CILINDRO|^CILINDRO|^KIT (DE )?PISTON|^PISTON|^ANILLOS?|^PIN PISTON|^SEGURO PISTON/,
    'motor--cilindros-pistones-y-anillos',
  ],
  [
    /^EMPAQUE|^SET (DE )?EMPAQUE|^JUEGO (DE )?EMPAQUE|^RETENEDOR|^PAR RETENEDOR|^SET RETENEDOR|^O ?RING|^O RIN|^SELLO/,
    'motor--empaques-y-retenedores',
  ],
  [
    /^(SET |KIT |JUEGO )?(DE )?VALVULAS?\b(?!.*LLANTA)|^ARBOL (DE )?LEVAS|^BALANCIN|^CULATA|^VARILLA DISTRIBUCION|^CADENA DISTRIBUCION|^TENSOR (AUTOMATICO|Y GUIA|DE )|^ENGRANE DISTRIBUCION|^GUIA DE VALVULA/,
    'motor--culata-y-distribucion',
  ],
  [/^CIGUENAL|^BIELA|^KIT BIELA|^BALANCEADOR/, 'motor--ciguenal-y-bielas'],
  [
    /CARBURADOR|^FLANYER|^BOQUILLA|^AGUJA|^FLOTADOR|^KIT (DE )?CARBURADOR|^CORTINA|^INYECTOR|^BOMBA (DE )?GASOLINA|^LLAVE (DE )?GASOLINA|^LLAVE GASOLINA|^MANGUERA (DE )?GASOLINA|^CODO ADMISION|^COPA/,
    'motor--carburacion-y-combustible',
  ],
  [
    /^BOMBA (DE )?ACEITE|^RADIADOR|^VENTILADOR|^TERMOSTATO|^BOMBA (DE )?AGUA|^ENFRIADOR/,
    'motor--lubricacion-y-enfriamiento',
  ],
  [
    /^ARRANCADOR|^MOTOR (DE )?ARRANQUE|^BENDIX|^CARBONES|^PORTA CARBONES|^PATILLA ARRANQUE|^PEDAL ARRANQUE|^SET PINONES PEDAL|ENGRANE ARRANQUE|^RELAY|^RELE/,
    'motor--sistema-de-arranque',
  ],
  // Escape
  [/MUFLA|^ESCAPE|^SILENCIADOR|^CODO|^EMPAQUE ESCAPE|^TERMOCONTRACTIL/, 'escape'],
  // Eléctrico
  [/^BATERIA|^CARGADOR (DE )?BATERIA/, 'sistema-electrico--baterias'],
  [/^BUJIA|^CDI|^BOBINA|^CAPUCHON|^PIPA|^ECU|^PULSADOR|^SENSOR/, 'sistema-electrico--encendido'],
  [
    /^NUCLEO|^ESTATOR|^REGULADOR|^RECTIFICADOR|^VOLANTE|^MAGNETO|^ROTOR/,
    'sistema-electrico--carga-estator-y-regulador',
  ],
  [
    /^BOMBILLO|^FOCO|^DIRECCIONAL|^STOP|^HALOGENO|^LED|^LUZ|^LUCES|^TIRA LED|^NEON|^FAROL|^CUARTO|^BASE (DE )?BOMBILLO|^BASE PARA HALOGENO|^BASE BOMBILLO|^FLASHER|^INTERMITENTE|^MICA|^LAMPARA|^EXPLORADORA|^OJO DE ANGEL|^XENON|^KIT XENON/,
    'sistema-electrico--iluminacion',
  ],
  [
    /^INTERRUPTOR|^SWITCH|^LLAVIN|^BOTON|^COMANDO|^CHAPA|^ALARMA|^PITO|^CLAXON|^CORNETA/,
    'sistema-electrico--interruptores-llavines-y-pitos',
  ],
  [
    /^RELOJ|^TABLERO|^VELOCIMETRO|^UNIDAD (DE )?VELOCIMETRO|^CABLE (DE )?VELOCIMETRO|^TACOMETRO|^SENSOR VELOCIMETRO|^MEDIDOR/,
    'sistema-electrico--instrumentos',
  ],
  [
    /^FUSIBLE|^TERMINAL|^ARNES|^CABLEADO|^CONECTOR|^SOCKET|^CABLE ELECTRICO|^ALAMBRE|^TAPE|^CINTA|^USB|^CARGADOR (USB|CELULAR)/,
    'sistema-electrico--cableado-y-fusibles',
  ],
  // Controles y manubrio
  [/^CABLE|^CHICOTE/, 'controles-y-manubrio--cables'],
  [/^MANILLA|^TAPA MANILLA|^SOPORTE MANILLA|^BASE MANILLA/, 'controles-y-manubrio--manillas'],
  [
    /^PUNO|^ACELERADOR|^PROTECTOR (DE )?MANOS|^CUBRE ?MANOS/,
    'controles-y-manubrio--punos-y-acelerador',
  ],
  [
    /^MANIVELA|^TRAVESANO|^TRABESANO|^PROTECTOR (DE )?MANIVELA|^CONTRAPESO|^ABRAZADERA MANIVELA|^ELEVADOR/,
    'controles-y-manubrio--manubrios',
  ],
  [/^ESPEJO/, 'controles-y-manubrio--espejos'],
  [
    /^PATILLA CAMBIOS|^PATILLA DE CAMBIOS|^PEDAL (DE )?CAMBIOS|^COBERTOR PATILLA/,
    'controles-y-manubrio--pedales-de-cambio',
  ],
  // Llantas y ruedas
  [/^LLANTA/, 'llantas-y-ruedas--llantas'],
  [
    /^NEUMATICO|^TUBO|^VALVULA LLANTA|^PROTECTOR NEUMATICO|^CINTA ARO|^FLAP/,
    'llantas-y-ruedas--neumaticos-tubos',
  ],
  [/^ARO|^RIN\b|^RADIO|^SET (DE )?RADIO|^RAYO|^NIPLE/, 'llantas-y-ruedas--aros-y-radios'],
  [
    /^BOCINA|^KIT BUSHING|^EJE (DEL|TRAS|DELANTERO|TRASERO|DE RUEDA)|^EJE RUEDA|^DISTANCIADOR|^BUJE|^BUSHING/,
    'llantas-y-ruedas--bocinas-y-ejes',
  ],
  // Suspensión y dirección
  [
    /^ROL\b|^ROLL\b|^BALINERA|^RODAMIENTO|^COJINETE|^CANASTA/,
    'suspension-y-direccion--rodamientos',
  ],
  [
    /^BARRA|^AMORTIGUADOR|^SUSPENSION|^RESORTE (DE )?(SUSPENSION|BARRA)|^BUJE (DE )?BARRA|^TUBO BARRA|^KIT HORQUI|^BOTELLA|^ACEITE BARRA|^MONOSHOCK|^TIJERA|^BASCULANTE|^GUARDA ?POLVO/,
    'suspension-y-direccion--suspension',
  ],
  [
    /^ESTERCIO|^TAZA|^DIRECCION|^AMORTIGUADOR DE DIRECCION|^PUENTE/,
    'suspension-y-direccion--direccion',
  ],
  // Carrocería y plásticos
  [
    /^FIBRA|^CARETA|^GUARDA|^TAPA LATERAL|^TAPAS LATERAL|^KIT (DE )?FIBRA|^COBERTOR|^CUBRE|^PROTECTOR|^SPOILER|^COLA|^BASE (DE )?GUARDA|^CUBIERTA|^PANEL|^VARILLA SUJETADORA|^PORTA FIBRA|^CALCOMANIA|^STICKER|^EMBLEMA|^LOGO|^DECAL|^KIT CALCA/,
    'carroceria-y-plasticos--fibras-guardabarros-y-caretas',
  ],
  [/^TANQUE|^TAPA (DE )?TANQUE|^TAPA TANQUE/, 'carroceria-y-plasticos--tanques'],
  [/^ASIENTO|^FORRO ASIENTO|^CUBRE ASIENTO|^SILLIN/, 'carroceria-y-plasticos--asientos'],
  [
    /^DESCANSAPIE|^HULE DESCANSAPIE|^POSAPIE|^ESTRIBO|^PATILLA|^PARAL|^CABALLETE|^SOPORTE (DE )?DESCANSA/,
    'carroceria-y-plasticos--descansapies-y-patillas',
  ],
  [
    /^PORTA PLACA|^PORTAPLACA|^PORTA ?PAQUETE|^PARRILLA|^MALETERO|^CAJON|^BAUL|^ALFORJA|^SOPORTE (DE )?MALETERO|^BASE (DE )?CAJON|^PORTA MALETA/,
    'carroceria-y-plasticos--parrillas-y-maleteros',
  ],
  // Accesorios y herramientas
  [
    /^PORTA CELULAR|^SOPORTE CELULAR|^FORRO (DE )?MOTO|^FUNDA|^CANDADO|^CADENA (DE )?SEGURIDAD|^PULPO|^ELASTICO|^CORREA|^LLAVERO|^SLIDER|^DEFENSA|^ANTIRROBO|^TRABA|^GANCHO|^RED |^CAMARA|^GPS|^PARLANTE|^GRIPS|^PORTA CASCO/,
    'accesorios',
  ],
  [
    /^LLAVE (L|T|COMBINADA|CRUZ|BUJIA|ALLEN|DE TUBO)|^DESARMADOR|^ALICATE|^EXTRACTOR|^HERRAMIENTA|^KIT HERRAMIENTA|^DADO|^MEDIDOR (DE )?AIRE|^BOMBA (DE )?AIRE|^COMPRESOR|^GATA|^LLAVE /,
    'herramientas',
  ],
  // Reglas de rescate (segunda pasada del clasificador original)
  [/^TENSOR|^CABEZOTE|^GUIA CADENA DISTRIBUCION/, 'motor--culata-y-distribucion'],
  [/^SUSPENCION|^TORRE/, 'suspension-y-direccion--suspension'],
  [/^ROLES/, 'suspension-y-direccion--rodamientos'],
  [/^DIAFRAGMA|^CHUPON|^FLANGER|^BOYA/, 'motor--carburacion-y-combustible'],
  [/^O-RING/, 'motor--empaques-y-retenedores'],
  [/^BULBO|^REFLECTOR/, 'sistema-electrico--iluminacion'],
  [/^INSTALACION/, 'sistema-electrico--cableado-y-fusibles'],
  [/^GAFA|^FAJA/, 'equipo-del-motociclista--protecciones-y-complementos'],
  [/^GORRA|^UNIFORME|^CAMISETA/, 'equipo-del-motociclista--chaquetas-y-ropa'],
  [/^COOLANT|^RESTAURADOR|^LIJA/, 'lubricantes-y-quimicos'],
  [/^DESCANSA/, 'carroceria-y-plasticos--descansapies-y-patillas'],
  [/^DESTORNILLADOR|^DESATORNILLADOR/, 'herramientas'],
  [
    /^TORNILLO|^TUERCA|^ARANDELA|^ESPARRAGO|^RESORTE|^PASADOR|^SEGURO|^PIN\b|^REMACHE|^GRAPA|^BOLTS?|^KIT TORNILLO|^ABRAZADERA/,
    'tornilleria',
  ],
];

/** Slug de la categoría más específica para un nombre del inventario. */
export function classify(name: string): string {
  const text = normalizeText(name);
  if (isHelmetName(text)) return helmetCategory(text);
  if (isHelmetAccessory(text)) return 'cascos--visores-y-accesorios';
  for (const [pattern, slug] of RULES) if (pattern.test(text)) return slug;
  return OTHER_PARTS;
}

/** Todos los slugs que puede devolver el clasificador (para comprobarlos contra la base). */
export function classifierSlugs(): string[] {
  return [
    ...new Set([
      ...RULES.map(([, slug]) => slug),
      OTHER_PARTS,
      'cascos',
      'cascos--cross',
      'cascos--pisteros',
      'cascos--modulares',
      'cascos--abiertos',
      'cascos--ninos',
      'cascos--visores-y-accesorios',
    ]),
  ];
}
