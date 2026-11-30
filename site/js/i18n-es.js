// Spanish strings for supervisor, student and print-sheet pages.
var ES = {
  errors: {
    bad_token: 'Este enlace no es válido o ya no está activo. Pide a la coordinación que te reenvíe tu enlace.',
    bad_code: 'El código QR expiró. Vuelve a escanear el QR del supervisor.',
    bad_request: 'La solicitud no es válida. Revisa el ID e inténtalo de nuevo.',
    not_setup: 'El sistema todavía no está configurado. Avisa a la coordinación.',
    busy: 'El servidor está ocupado. Reintentando…',
    server_error: 'Error del servidor. Inténtalo de nuevo en unos segundos.',
    bad_admin_key: 'Clave de administrador incorrecta.',
    network: 'Sin conexión con el servidor.',
    not_configured: 'La dirección del servidor no está configurada.'
  },
  sup: {
    title: 'Supervisor',
    loading: 'Cargando…',
    noToken: 'Falta el enlace del supervisor. Abre el enlace que recibiste por correo.',
    noCache: 'Sin conexión y sin datos guardados. Conéctate a internet para abrir esta página por primera vez.',
    supervisor: 'Supervisor',
    with: 'Con',
    registered: 'registrados',
    of: 'de',
    pending: 'por sincronizar',
    offline: 'Sin conexión: los registros se guardan y se enviarán solos.',
    scan: 'Escanear carnet',
    scanStop: 'Cerrar cámara',
    manual: 'Ingresar ID',
    showQr: 'Mostrar QR',
    idLabel: 'ID de estudiante (9 dígitos)',
    register: 'Registrar',
    badId: 'El ID debe tener exactamente 9 dígitos.',
    cameraError: 'No se pudo abrir la cámara. Revisa los permisos o usa «Ingresar ID».',
    recent: 'Recientes',
    noRecent: 'Aún no hay registros.',
    dupe: 'Ya registrado',
    dupeAt: function (time, by) { return 'Ya registrado (' + time + ', por ' + by + ')'; },
    dupeServer: function (name, by) { return name + ': ya registrado por ' + by; },
    okTitle: 'Registrado',
    wrongRoomMsg: function (room) { return 'Este estudiante no pertenece a esta aula. Aula asignada: ' + room + '. Indíquele al estudiante. ¿Registrar aquí de todos modos?'; },
    unknownMsg: function (id) { return 'El ID ' + id + ' no está en la lista del examen. ¿Registrar de todos modos?'; },
    registerHere: 'Registrar aquí',
    registerAnyway: 'Registrar',
    cancel: 'Cancelar',
    chip: { ok: 'OK', wrong_room: 'Otra aula', unknown: 'No listado', pending: 'Pendiente' },
    tabs: { scan: 'Escanear', list: 'Lista', qr: 'QR' },
    sync: { online: 'En línea', offline: 'Sin conexión' },
    pendingN: function (n) { return n + (n === 1 ? ' pendiente' : ' pendientes'); },
    camHint: 'Toca para abrir la cámara',
    search: 'Buscar por nombre o ID',
    filter: { all: 'Todos', missing: 'Faltan', done: 'Registrados' },
    missing: 'Falta',
    others: 'Otros registrados aquí',
    emptyList: 'Ningún estudiante coincide con la búsqueda.',
    registerWho: function (name) { return '¿Registrar a ' + name + '?'; },
    registerWhoMsg: function (id) { return 'ID ' + id + '. Se registrará como ingreso manual.'; },
    wrongRoomTitle: 'Aula distinta',
    unknownTitle: 'ID no listado',
    errorTitle: 'No se pudo abrir',
    qrTitle: 'Autoregistro',
    qrHelp: 'Escanea este código con tu celular para registrarte',
    qrOffline: 'Sin conexión: el QR de autoregistro necesita internet',
    qrRenew: function (s) { return 'Se renueva en ' + s + ' s'; },
    close: 'Cerrar'
  },
  checkin: {
    title: 'Registro de asistencia',
    badLink: 'El enlace está incompleto. Vuelve a escanear el QR del supervisor.',
    idLabel: 'ID de estudiante (9 dígitos)',
    submit: 'Registrarme',
    badId: 'El ID debe tener exactamente 9 dígitos.',
    sending: 'Registrando…',
    retrying: function (n) { return 'Reintentando (' + n + ' de 5)…'; },
    failed: 'No se pudo completar el registro. Revisa tu conexión e inténtalo otra vez.',
    ok: '¡Registro exitoso!',
    room: 'Aula',
    wrongRoom: function (room) { return 'Quedaste registrado en esta aula, pero tu aula asignada es ' + room + '. Informa al supervisor.'; },
    dupe: 'Ya estabas registrado.',
    again: 'Registrar otro ID',
    wrongRoomTitle: 'Registrado en otra aula',
    expiredTitle: 'El QR expiró',
    expiredHelp: 'Pide al supervisor que te muestre el QR de su pantalla y escanéalo de nuevo.',
    errorTitle: 'No se pudo registrar'
  },
  print: {
    title: 'Enlaces de supervisores',
    room: 'Aula',
    steps: [
      'Abre tu enlace en el celular (o escanea este QR).',
      'Escanea el carnet de cada estudiante al ingresar al aula.',
      'Si falla el escáner, usa «Ingresar ID» y escribe los 9 dígitos.'
    ],
    private: 'Personal e intransferible'
  },
  index: {
    title: 'Registro de asistencia a exámenes',
    lead: 'Los supervisores registran a los estudiantes escaneando el QR del carnet o escribiendo su ID de 9 dígitos. Los estudiantes también pueden registrarse con el QR que muestra el supervisor.',
    supervisor: 'Si eres supervisor, abre el enlace que recibiste por correo.',
    admin: 'Administración',
    hint: 'Abre el enlace que recibiste por correo para empezar.',
    tiles: [
      { icon: 'camera', t: 'Escanear', d: 'Lee el QR del carnet o escribe el ID de 9 dígitos.' },
      { icon: 'qr', t: 'Autoregistro', d: 'Los estudiantes se registran con el QR de tu pantalla.' },
      { icon: 'chart', t: 'Reporte', d: 'Asistencia por aula en tiempo real y descarga en CSV.' }
    ]
  },
  // Plain-text email drafted from the admin page (mailto:).
  email: {
    subject: function (classroom) { return 'Registro de asistencia – Aula ' + classroom; },
    body: function (name, classroom, link) {
      return [
        'Hola ' + name + ',',
        '',
        'Usted es supervisor del aula ' + classroom + '. Su enlace personal para registrar la asistencia es:',
        '',
        link,
        '',
        'No comparta este enlace.',
        '',
        '- Ábralo en su teléfono y permita el acceso a la cámara.',
        '- Escanee el código QR de la credencial de cada estudiante.',
        '- Si un estudiante no tiene credencial, use «Ingresar ID».',
        '- Use «Mostrar QR» para que los estudiantes se registren ellos mismos.',
        '- Si un estudiante pertenece a otra aula, la aplicación se lo advertirá; aun así puede registrarlo.',
        '',
        'Gracias.'
      ].join('\n');
    }
  }
};
