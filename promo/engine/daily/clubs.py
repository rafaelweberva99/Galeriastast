# Tabla de clubes para el video diario del estadio.
# slug (de /rankings) -> nombre corto (gráfico), nombre hablado (voz), etiqueta de la pastilla, kit (clave de KITS en gs_common.js),
# color barra, color detalle, color pastilla, color texto pastilla.
# Un club que no esté aquí usa el color del sitio (borde de su tarjeta en /rankings) y queda anotado en el log para revisarlo.
CLUBS = {
    # Primera División
    'universidad-de-chile': ('U. de Chile', 'la U', 'U. DE CHILE', 'azul', '#1638b0', '#e11d2e', '#1638b0', '#fff'),
    'colo-colo': ('Colo-Colo', 'Colo-Colo', 'COLO-COLO', 'albo', '#f4f4f4', '#141414', '#f4f4f4', '#141414'),
    'universidad-catolica': ('U. Católica', 'la Católica', 'U. CATÓLICA', 'cruzado', '#f2f2ee', '#2a5bd7', '#2a5bd7', '#fff'),
    'everton': ('Everton', 'Everton', 'EVERTON', 'everton', '#2464bf', '#ffd200', '#2464bf', '#fff'),
    'coquimbo-unido': ('Coquimbo', 'Coquimbo', 'COQUIMBO', 'pirata', '#ffd700', '#111111', '#ffd700', '#141414'),
    'palestino': ('Palestino', 'Palestino', 'PALESTINO', 'palestino', '#f4f4f4', '#15803d', '#15803d', '#fff'),
    'union-la-calera': ('La Calera', 'La Calera', 'LA CALERA', 'calera', '#e60000', '#ffffff', '#e60000', '#fff'),
    'audax-italiano': ('Audax', 'Audax', 'AUDAX', 'audax', '#0a9a6a', '#ffffff', '#0a9a6a', '#fff'),
    'la-serena': ('La Serena', 'La Serena', 'LA SERENA', 'serena', '#a50d12', '#ffffff', '#a50d12', '#fff'),
    'deportes-limache': ('Limache', 'Limache', 'LIMACHE', 'limache', '#ee1111', '#111111', '#ee1111', '#fff'),
    'ohiggins': ("O'Higgins", "O'Higgins", "O'HIGGINS", 'celeste', '#5bbcf2', '#ffffff', '#5bbcf2', '#fff'),
    'nublense': ('Ñublense', 'Ñublense', 'ÑUBLENSE', 'nublense', '#ee1111', '#ffffff', '#ee1111', '#fff'),
    'cobresal': ('Cobresal', 'Cobresal', 'COBRESAL', 'cobresal', '#ff6a00', '#ffffff', '#ff6a00', '#fff'),
    'deportes-concepcion': ('D. Concepción', 'Deportes Concepción', 'D. CONCEPCIÓN', 'morado', '#6d28d9', '#ffffff', '#6d28d9', '#fff'),
    'huachipato': ('Huachipato', 'Huachipato', 'HUACHIPATO', 'huachipato', '#2060af', '#111111', '#2060af', '#fff'),
    'universidad-de-concepcion': ('U. de Conce', 'la U de Conce', 'U. DE CONCE', 'udec', '#facc15', '#0b1f5c', '#facc15', '#0b1f5c'),
    # Primera B
    'cobreloa': ('Cobreloa', 'Cobreloa', 'COBRELOA', 'cobreloa', '#ff6600', '#ffffff', '#ff6600', '#fff'),
    'santiago-wanderers': ('Wanderers', 'Wanderers', 'WANDERERS', 'verde', '#206040', '#ffffff', '#206040', '#fff'),
    'curico-unido': ('Curicó', 'Curicó', 'CURICÓ', 'curico', '#f4f4f4', '#e60000', '#e60000', '#fff'),
    'rangers': ('Rangers', 'Rangers', 'RANGERS', 'rangers', '#ee0000', '#111111', '#ee0000', '#fff'),
    'san-luis': ('San Luis', 'San Luis', 'SAN LUIS', 'sanluis', '#ffd800', '#1d3d8f', '#ffd800', '#141414'),
    'union-espanola': ('U. Española', 'Unión Española', 'UNIÓN ESPAÑOLA', 'uespanola', '#d50000', '#ffd200', '#d50000', '#fff'),
    'union-san-felipe': ('San Felipe', 'San Felipe', 'SAN FELIPE', 'sanfelipe', '#f6f6f6', '#d81e2c', '#f6f6f6', '#141414'),
    # Resto de la B: colores de la camiseta según data/catalog/identities.json del sitio (kit en línea)
    'puerto-montt': ('Puerto Montt', 'Puerto Montt', 'PUERTO MONTT', "{ c: '#00843d', c2: '#006b31', trim: '#ffffff', legs: '#f6f6f6' }", '#00843d', '#ffffff', '#00843d', '#fff'),
    'trasandino': ('Trasandino', 'Trasandino', 'TRASANDINO', "{ c: '#11965d', c2: '#0c7a4b', trim: '#ffffff', legs: '#f6f6f6' }", '#11965d', '#ffffff', '#11965d', '#fff'),
    'deportes-antofagasta': ('Antofagasta', 'Antofagasta', 'ANTOFAGASTA', "{ c: '#5aaee0', c2: '#4690bd', trim: '#ffffff', legs: '#f2f2f2' }", '#5aaee0', '#ffffff', '#5aaee0', '#fff'),
    'copiapo': ('Copiapó', 'Copiapó', 'COPIAPÓ', "{ c: '#f6f6f6', c2: '#d8d8d8', trim: '#c8102e', legs: '#c8102e' }", '#f6f6f6', '#c8102e', '#c8102e', '#fff'),
    'deportes-temuco': ('Temuco', 'Temuco', 'TEMUCO', "{ c: '#f6f6f6', c2: '#d8d8d8', trim: '#00843d', stripe: ['hstripes', '#00843d'], legs: '#f6f6f6' }", '#00843d', '#ffffff', '#00843d', '#fff'),
    'magallanes': ('Magallanes', 'Magallanes', 'MAGALLANES', "{ c: '#f6f6f6', c2: '#d8d8d8', trim: '#5bb3e6', stripe: ['stripes', '#5bb3e6'], legs: '#f6f6f6' }", '#5bb3e6', '#ffffff', '#5bb3e6', '#fff'),
    'san-marcos-de-arica': ('San Marcos', 'San Marcos', 'SAN MARCOS', "{ c: '#00a3e0', c2: '#0082b3', trim: '#ffffff', legs: '#00a3e0' }", '#00a3e0', '#ffffff', '#00a3e0', '#fff'),
    'deportes-iquique': ('Iquique', 'Iquique', 'IQUIQUE', "{ c: '#00a3e0', c2: '#0082b3', trim: '#111111', legs: '#00a3e0' }", '#00a3e0', '#111111', '#00a3e0', '#fff'),
    'deportes-recoleta': ('Recoleta', 'Recoleta', 'RECOLETA', "{ c: '#1c4fa1', c2: '#163f80', trim: '#ffffff', legs: '#1c4fa1' }", '#1c4fa1', '#ffffff', '#1c4fa1', '#fff'),
    'deportes-santa-cruz': ('Santa Cruz', 'Santa Cruz', 'SANTA CRUZ', "{ c: '#1c4fa1', c2: '#163f80', trim: '#ffffff', legs: '#1c4fa1' }", '#1c4fa1', '#ffffff', '#1c4fa1', '#fff'),
}
# Nombres cortos para clubes de la B sin kit propio (se usa el color del sitio)
NAMES = {
    'copiapo': ('Copiapó', 'Copiapó', 'COPIAPÓ'),
    'deportes-antofagasta': ('Antofagasta', 'Antofagasta', 'ANTOFAGASTA'),
    'deportes-iquique': ('Iquique', 'Iquique', 'IQUIQUE'),
    'deportes-recoleta': ('Recoleta', 'Recoleta', 'RECOLETA'),
    'deportes-santa-cruz': ('Santa Cruz', 'Santa Cruz', 'SANTA CRUZ'),
    'deportes-temuco': ('Temuco', 'Temuco', 'TEMUCO'),
    'magallanes': ('Magallanes', 'Magallanes', 'MAGALLANES'),
    'puerto-montt': ('Puerto Montt', 'Puerto Montt', 'PUERTO MONTT'),
    'san-marcos-de-arica': ('San Marcos', 'San Marcos', 'SAN MARCOS'),
}


def lum(hexc):
    h = hexc.lstrip('#')
    if len(h) == 3: h = ''.join(c * 2 for c in h)
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def darker(hexc, f=0.8):
    h = hexc.lstrip('#')
    if len(h) == 3: h = ''.join(c * 2 for c in h)
    return '#' + ''.join(f'{int(int(h[i:i + 2], 16) * f):02x}' for i in (0, 2, 4))


def info(slug, site_name, site_color):
    """Devuelve dict con todo lo necesario para dibujar y nombrar al club."""
    if slug in CLUBS:
        short, say, label, kit, c1, c2, pbg, pfg = CLUBS[slug]
        return dict(slug=slug, short=short, say=say, label=label, kit=kit if kit.startswith('{') else f'KITS.{kit}', c1=c1, c2=c2, pbg=pbg, pfg=pfg, known=True)
    short, say, label = NAMES.get(slug, (site_name, site_name, site_name.upper()))
    c = site_color or '#888888'
    light = lum(c) > 0.6
    kit = "{ c: '%s', c2: '%s', trim: '%s', legs: '%s' }" % (c, darker(c), '#141414' if light else '#ffffff', '#141414' if light else c)
    return dict(slug=slug, short=short, say=say, label=label, kit=kit, c1=c, c2='#141414' if light else '#ffffff', pbg=c,
                pfg='#141414' if light else '#fff', known=False)
