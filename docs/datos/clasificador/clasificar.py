import re, unicodedata, sys, pandas as pd, json

def norm(s):
    s = unicodedata.normalize('NFKD', str(s)).encode('ascii','ignore').decode().upper()
    return re.sub(r'\s+',' ', s).strip()

# Árbol: (categoria, subcategoria) -> reglas en orden de prioridad
R = [
 # Equipo del motociclista
 (r'^CASCO|\bVISOR\b|SOPORTE VISOR|INTERCOMUNICADOR', ('Equipo del motociclista','Cascos y visores')),
 (r'^GUANTE', ('Equipo del motociclista','Guantes')),
 (r'^JACKET|^CHAQUETA|^CHALECO|^PANTALON|^CAMISA|^SUETER|^BUZO|^HOODIE', ('Equipo del motociclista','Chaquetas y ropa')),
 (r'^CAPA\b|IMPERMEABLE|^POLAINA|^CUBRE ?ZAPATO', ('Equipo del motociclista','Ropa para lluvia')),
 (r'^BOTA|^ZAPATO', ('Equipo del motociclista','Botas')),
 (r'RODILLERA|CODERA|PECHERA|^PROTECTOR (DE )?(RODILLA|CODO|PECHO|ESPALDA|CUELLO)|^CUELLERA|^PASAMONTA|^BALACLAVA|^MASCARA|^LENTE', ('Equipo del motociclista','Protecciones y complementos')),
 (r'^BOLSO|^MOCHILA|^CANGURO|PIERNERA|^MALETIN', ('Equipo del motociclista','Bolsos y mochilas')),
 # Lubricantes y químicos
 (r'^ACEITE|LUBRICANTE|^GRASA|^REFRIGERANTE|^LIQUIDO|^ADITIVO|^LIMPIA|^DESENGRASANTE|^SILICON|^SELLADOR|^PILOT\b|^SPRAY|^ABRILLANTADOR|^CERA\b|^PEGAMENTO|^LOCTITE|^SHAMPOO|^PINTURA|^SLIME|^PARCHE|CAJA PARCHE', ('Lubricantes y químicos',None)),
 # Filtros
 (r'^FILTRO|DEPURADOR', ('Motor','Filtros')),
 (r'^SET MANILLA', ('Controles y manubrio','Manillas')),
 # Frenos
 (r'^PASTILLA|^ZAPATA|^BANDA(S)? (DE )?FRENO|^BANDAS?\b', ('Frenos','Pastillas y zapatas')),
 (r'^DISCO (DE )?FRENO|^DISCO (DEL|TRAS|DELANTERO|TRASERO)', ('Frenos','Discos de freno')),
 (r'^CALIPER|^BOMBA (DE )?FRENO|^MORDAZA|^PISTON (DE )?CALIPER|KIT CALIPER|^RECIPIENTE|^MANGUERA (DE )?FRENO|^LEVA (DE )?FRENO|^VARILLA (DE )?FRENO|^PEDAL (DE )?FRENO', ('Frenos','Calipers, bombas y mandos')),
 # Transmisión
 (r'^CADENA', ('Transmisión','Cadenas')),
 (r'^PINON|^PINONES|^SET (DE )?PINON|^KIT (DE )?ARRASTRE|^KIT TRANSMISION|^SPROCKET|^CORONA|^PORTA PINON|^HULE PORTA PINON|^COMPENSADOR|^TENSOR CADENA (TRACCION|UNIVERSAL)|^GUIA CADENA|^DESLIZADOR|^PATIN', ('Transmisión','Piñones y kits de arrastre')),
 (r'^CAJA (DE )?CAMBIOS|^HORQUILLA|^SELECTOR|^EJE (DE )?CAMBIOS|^TAMBOR', ('Transmisión','Caja de cambios')),
 (r'^(SET |KIT )?(DE )?(DISCOS?|PATINADORES|RESORTES?|PRENSA|CANASTA|LEVA|TAPA)? ?(DE )?CLUTCH|^(SET |KIT )?(DE )?DISCOS? (DE )?CLUTCH|^EMBRAGUE|^CENTRIFUGO|^CAMPANA|^MANZANA', ('Transmisión','Clutch')),
 # Motor
 (r'^KIT (DE )?CILINDRO|^CILINDRO|^KIT (DE )?PISTON|^PISTON|^ANILLOS?|^PIN PISTON|^SEGURO PISTON', ('Motor','Cilindros, pistones y anillos')),
 (r'^EMPAQUE|^SET (DE )?EMPAQUE|^JUEGO (DE )?EMPAQUE|^RETENEDOR|^PAR RETENEDOR|^SET RETENEDOR|^O ?RING|^O RIN|^SELLO', ('Motor','Empaques y retenedores')),
 (r'^(SET |KIT |JUEGO )?(DE )?VALVULAS?\b(?!.*LLANTA)|^ARBOL (DE )?LEVAS|^BALANCIN|^CULATA|^VARILLA DISTRIBUCION|^CADENA DISTRIBUCION|^TENSOR (AUTOMATICO|Y GUIA|DE )|^ENGRANE DISTRIBUCION|^GUIA DE VALVULA', ('Motor','Culata y distribución')),
 (r'^CIGUENAL|^BIELA|^KIT BIELA|^BALANCEADOR', ('Motor','Cigüeñal y bielas')),
 (r'CARBURADOR|^FLANYER|^BOQUILLA|^AGUJA|^FLOTADOR|^KIT (DE )?CARBURADOR|^CORTINA|^INYECTOR|^BOMBA (DE )?GASOLINA|^LLAVE (DE )?GASOLINA|^LLAVE GASOLINA|^MANGUERA (DE )?GASOLINA|^CODO ADMISION|^COPA', ('Motor','Carburación y combustible')),
 (r'^BOMBA (DE )?ACEITE|^RADIADOR|^VENTILADOR|^TERMOSTATO|^BOMBA (DE )?AGUA|^ENFRIADOR', ('Motor','Lubricación y enfriamiento')),
 (r'^ARRANCADOR|^MOTOR (DE )?ARRANQUE|^BENDIX|^CARBONES|^PORTA CARBONES|^PATILLA ARRANQUE|^PEDAL ARRANQUE|^SET PINONES PEDAL|ENGRANE ARRANQUE|^RELAY|^RELE', ('Motor','Sistema de arranque')),
 # Escape
 (r'MUFLA|^ESCAPE|^SILENCIADOR|^CODO|^EMPAQUE ESCAPE|^TERMOCONTRACTIL', ('Escape',None)),
 # Eléctrico
 (r'^BATERIA|^CARGADOR (DE )?BATERIA', ('Sistema eléctrico','Baterías')),
 (r'^BUJIA|^CDI|^BOBINA|^CAPUCHON|^PIPA|^ECU|^PULSADOR|^SENSOR', ('Sistema eléctrico','Encendido')),
 (r'^NUCLEO|^ESTATOR|^REGULADOR|^RECTIFICADOR|^VOLANTE|^MAGNETO|^ROTOR', ('Sistema eléctrico','Carga (estator y regulador)')),
 (r'^BOMBILLO|^FOCO|^DIRECCIONAL|^STOP|^HALOGENO|^LED|^LUZ|^LUCES|^TIRA LED|^NEON|^FAROL|^CUARTO|^BASE (DE )?BOMBILLO|^BASE PARA HALOGENO|^BASE BOMBILLO|^FLASHER|^INTERMITENTE|^MICA|^LAMPARA|^EXPLORADORA|^OJO DE ANGEL|^XENON|^KIT XENON', ('Sistema eléctrico','Iluminación')),
 (r'^INTERRUPTOR|^SWITCH|^LLAVIN|^BOTON|^COMANDO|^CHAPA|^ALARMA|^PITO|^CLAXON|^CORNETA', ('Sistema eléctrico','Interruptores, llavines y pitos')),
 (r'^RELOJ|^TABLERO|^VELOCIMETRO|^UNIDAD (DE )?VELOCIMETRO|^CABLE (DE )?VELOCIMETRO|^TACOMETRO|^SENSOR VELOCIMETRO|^MEDIDOR', ('Sistema eléctrico','Instrumentos')),
 (r'^FUSIBLE|^TERMINAL|^ARNES|^CABLEADO|^CONECTOR|^SOCKET|^CABLE ELECTRICO|^ALAMBRE|^TAPE|^CINTA|^USB|^CARGADOR (USB|CELULAR)', ('Sistema eléctrico','Cableado y fusibles')),
 # Cables y controles
 (r'^CABLE|^CHICOTE', ('Controles y manubrio','Cables')),
 (r'^MANILLA|^TAPA MANILLA|^SOPORTE MANILLA|^BASE MANILLA', ('Controles y manubrio','Manillas')),
 (r'^PUNO|^ACELERADOR|^PROTECTOR (DE )?MANOS|^CUBRE ?MANOS', ('Controles y manubrio','Puños y acelerador')),
 (r'^MANIVELA|^TRAVESANO|^TRABESANO|^PROTECTOR (DE )?MANIVELA|^CONTRAPESO|^ABRAZADERA MANIVELA|^ELEVADOR', ('Controles y manubrio','Manubrios')),
 (r'^ESPEJO', ('Controles y manubrio','Espejos')),
 (r'^PATILLA CAMBIOS|^PATILLA DE CAMBIOS|^PEDAL (DE )?CAMBIOS|^COBERTOR PATILLA', ('Controles y manubrio','Pedales de cambio')),
 # Ruedas
 (r'^LLANTA', ('Llantas y ruedas','Llantas')),
 (r'^NEUMATICO|^TUBO|^VALVULA LLANTA|^PROTECTOR NEUMATICO|^CINTA ARO|^FLAP', ('Llantas y ruedas','Neumáticos (tubos)')),
 (r'^ARO|^RIN\b|^RADIO|^SET (DE )?RADIO|^RAYO|^NIPLE', ('Llantas y ruedas','Aros y radios')),
 (r'^BOCINA|^KIT BUSHING|^EJE (DEL|TRAS|DELANTERO|TRASERO|DE RUEDA)|^EJE RUEDA|^DISTANCIADOR|^BUJE|^BUSHING', ('Llantas y ruedas','Bocinas y ejes')),
 # Suspensión y dirección
 (r'^ROL\b|^ROLL\b|^BALINERA|^RODAMIENTO|^COJINETE|^CANASTA', ('Suspensión y dirección','Rodamientos')),
 (r'^BARRA|^AMORTIGUADOR|^SUSPENSION|^RESORTE (DE )?(SUSPENSION|BARRA)|^BUJE (DE )?BARRA|^TUBO BARRA|^KIT HORQUI|^BOTELLA|^ACEITE BARRA|^MONOSHOCK|^TIJERA|^BASCULANTE|^GUARDA ?POLVO', ('Suspensión y dirección','Suspensión')),
 (r'^ESTERCIO|^TAZA|^DIRECCION|^AMORTIGUADOR DE DIRECCION|^PUENTE', ('Suspensión y dirección','Dirección')),
 # Carrocería
 (r'^FIBRA|^CARETA|^GUARDA|^TAPA LATERAL|^TAPAS LATERAL|^KIT (DE )?FIBRA|^COBERTOR|^CUBRE|^PROTECTOR|^SPOILER|^COLA|^BASE (DE )?GUARDA|^CUBIERTA|^PANEL|^VARILLA SUJETADORA|^PORTA FIBRA|^CALCOMANIA|^STICKER|^EMBLEMA|^LOGO|^DECAL|^KIT CALCA', ('Carrocería y plásticos','Fibras, guardabarros y caretas')),
 (r'^TANQUE|^TAPA (DE )?TANQUE|^TAPA TANQUE', ('Carrocería y plásticos','Tanques')),
 (r'^ASIENTO|^FORRO ASIENTO|^CUBRE ASIENTO|^SILLIN', ('Carrocería y plásticos','Asientos')),
 (r'^DESCANSAPIE|^HULE DESCANSAPIE|^POSAPIE|^ESTRIBO|^PATILLA|^PARAL|^CABALLETE|^SOPORTE (DE )?DESCANSA', ('Carrocería y plásticos','Descansapiés y patillas')),
 (r'^PORTA PLACA|^PORTAPLACA|^PORTA ?PAQUETE|^PARRILLA|^MALETERO|^CAJON|^BAUL|^ALFORJA|^SOPORTE (DE )?MALETERO|^BASE (DE )?CAJON|^PORTA MALETA', ('Carrocería y plásticos','Parrillas y maleteros')),
 # Accesorios
 (r'^PORTA CELULAR|^SOPORTE CELULAR|^FORRO (DE )?MOTO|^FUNDA|^CANDADO|^CADENA (DE )?SEGURIDAD|^PULPO|^ELASTICO|^CORREA|^LLAVERO|^SLIDER|^DEFENSA|^ANTIRROBO|^TRABA|^GANCHO|^RED |^CAMARA|^GPS|^PARLANTE|^GRIPS|^PORTA CASCO', ('Accesorios',None)),
 (r'^LLAVE (L|T|COMBINADA|CRUZ|BUJIA|ALLEN|DE TUBO)|^DESARMADOR|^ALICATE|^EXTRACTOR|^HERRAMIENTA|^KIT HERRAMIENTA|^DADO|^MEDIDOR (DE )?AIRE|^BOMBA (DE )?AIRE|^COMPRESOR|^GATA|^LLAVE ', ('Herramientas',None)),
 (r'^TENSOR|^CABEZOTE|^GUIA CADENA DISTRIBUCION', ('Motor','Culata y distribución')),
 (r'^SUSPENCION|^TORRE', ('Suspensión y dirección','Suspensión')),
 (r'^ROLES', ('Suspensión y dirección','Rodamientos')),
 (r'^DIAFRAGMA|^CHUPON|^FLANGER|^BOYA', ('Motor','Carburación y combustible')),
 (r'^O-RING', ('Motor','Empaques y retenedores')),
 (r'^BULBO|^REFLECTOR', ('Sistema eléctrico','Iluminación')),
 (r'^INSTALACION', ('Sistema eléctrico','Cableado y fusibles')),
 (r'^GAFA|^FAJA|^PINLOCK', ('Equipo del motociclista','Protecciones y complementos')),
 (r'^GORRA|^UNIFORME|^CAMISETA', ('Equipo del motociclista','Chaquetas y ropa')),
 (r'^COOLANT|^RESTAURADOR|^LIJA', ('Lubricantes y químicos',None)),
 (r'^DESCANSA', ('Carrocería y plásticos','Descansapiés y patillas')),
 (r'^DESTORNILLADOR|^DESATORNILLADOR', ('Herramientas',None)),
 (r'^TORNILLO|^TUERCA|^ARANDELA|^ESPARRAGO|^RESORTE|^PASADOR|^SEGURO|^PIN\b|^REMACHE|^GRAPA|^BOLTS?|^KIT TORNILLO|^ABRAZADERA', ('Tornillería',None)),
 (r'^HULE|^GOMA|^BASE|^SOPORTE|^PLATINA|^EJE|^PORTA|^TAPA|^TAPON|^MANGUERA|^KIT|^SET', ('Otros repuestos',None)),
]
RC=[(re.compile(p),c) for p,c in R]

def clasificar(nombre):
    n=norm(nombre)
    for rx,c in RC:
        if rx.search(n): return c
    return ('Otros repuestos',None)

if __name__=='__main__':
    df=pd.read_excel(sys.argv[1],dtype={'Codigo Articulo':str})
    df['cat']=df.Nombre.map(clasificar)
    df['c1']=df.cat.str[0]; df['c2']=df.cat.str[1]
    print(df.c1.value_counts().to_string())
    print('coverage',(df.c1!='Por clasificar').mean())
    print(df.groupby(['c1','c2'],dropna=False).size().to_string())
    unc=df[df.c1=='Por clasificar'].Nombre.map(lambda s: norm(s).split()[0] if norm(s) else '')
    print(unc.value_counts().head(60).to_dict())
    df.to_pickle(sys.argv[2])
