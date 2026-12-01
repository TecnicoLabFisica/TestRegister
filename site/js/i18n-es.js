// Spanish strings for supervisor, student and print-sheet pages.
var ES = {
  errors: {
    bad_token: 'Este enlace no es válido o ya no está activo. Pide a la coordinación que te reenvíe tu enlace.',
    closed: 'El registro de asistencia ha finalizado.',
    not_started: 'El registro de asistencia aún no ha comenzado.',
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
    notStarted: 'El registro de asistencia aún no ha comenzado. Recarga esta página al inicio de la prueba.',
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
    cameraError: 'No se pudo abrir la cámara. Revisa los permisos o escribe el ID en el campo de abajo.',
    recent: 'Recientes',
    noRecent: 'Aún no hay registros.',
    dupe: 'Ya registrado',
    dupeAt: function (time, by) { return 'Ya registrado (' + time + ', por ' + by + ')'; },
    dupeServer: function (name, by) { return name + ': ya registrado por ' + by; },
    okTitle: 'Registrado',
    wrongRoomMsg: function (name, room) { return name + ' no pertenece a esta aula. Aula asignada: ' + room + '. Indíquele al estudiante. ¿Registrar aquí de todos modos?'; },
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
    registerScanMsg: function (id, room) { return 'ID ' + id + ' · Aula ' + room; },
    qrUnknown: 'Código QR no reconocido. Escanea el QR del carnet o escribe el ID.',
    nameNotFoundTitle: 'No encontrado',
    nameNotFound: function (name) { return name + ' no está en la lista del examen. Búscalo en «Lista» o escribe su ID.'; },
    nameAmbiguousTitle: 'Varios estudiantes',
    nameAmbiguous: 'Varios estudiantes con ese nombre. Escribe su ID en el campo de abajo.',
    understood: 'Entendido',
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
      'Si falla el escáner, escribe los 9 dígitos en el campo «ID de estudiante (9 dígitos)».'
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
  // d = {group, greeting, people:[{prof, link}], room, n, details:{exam, subject, dateText, start, end, duration, pickupBy, pickupPlace, contact, signature}}
  email: {
    subject: function (d) { return 'Supervisión de la ' + d.details.exam + ' – ' + d.details.subject + ' – ' + d.room; },
    body: function (d) {
      var x = d.details, g = d.group, sup = ES.sup;
      var v = function (usted, ustedes) { return g ? ustedes : usted; };
      var L = [d.greeting + ':', ''];
      L.push(v('A continuación, encontrará', 'A continuación, encontrarán') + ' la información para la supervisión de la ' + x.exam + ' de ' + x.subject + (g ? ' en ' + d.room : '') + '.', '');
      L.push('INFORMACIÓN GENERAL');
      L.push('• Fecha: ' + x.dateText + '.');
      L.push('• Hora y duración: la prueba se rendirá entre las ' + x.start + ' y las ' + x.end + '. Tiene una duración de ' + x.duration +
        ' minutos, contados desde el momento en que ' + v('usted decida', 'los supervisores decidan') + ' dar inicio a la prueba.');
      L.push('• Lugar: ' + d.room + '.');
      L.push('• Estudiantes: ' + d.n + '.');
      if (g) L.push('• Supervisores asignados: ' + d.people.length + '.');
      L.push('• Retiro de pruebas: ' + (g
        ? 'las pruebas se retiran en ' + x.pickupPlace + ' hasta las ' + x.pickupBy + '. ' + (d.people.length > 2
          ? 'Al ser un grupo numeroso de supervisores, no es necesario que todos acudan: basta con que al menos dos profesores se ofrezcan a retirar las pruebas y a devolverlas una vez finalizada la prueba. Agradeceré que quienes puedan hacerlo respondan a todos en este correo para coordinar.'
          : 'Basta con que uno de los dos las retire y, al finalizar, las devuelva en el mismo lugar. Agradeceré que respondan a todos en este correo para coordinar quién lo hará.')
        : 'retire las pruebas en ' + x.pickupPlace + ' hasta las ' + x.pickupBy + ' y, al finalizar, devuélvalas en el mismo lugar.'), '');
      L.push('REGISTRO DE ASISTENCIA');
      L.push('La asistencia se registra desde el teléfono, sin papel.', '');
      if (g) {
        d.people.forEach(function (p) { L.push(p.prof + ': ' + p.link); });
        L.push('', 'Cada profesor use su propio enlace y no lo comparta.', '');
      } else {
        L.push('Su enlace personal (no lo comparta):', d.people[0].link, '');
      }
      L.push(v('Le recomiendo', 'Les recomiendo') + ' abrirlo una vez antes del examen, de preferencia con Wi-Fi, para que quede guardado en su teléfono; ' + v('verá', 'verán') + ' un aviso de que el registro aún no ha comenzado. El registro se activará al inicio de la prueba.', '');
      L.push('1. ' + v('Ábralo', 'Ábranlo') + ' en su teléfono y ' + v('permita', 'permitan') + ' el acceso a la cámara.');
      L.push('2. ' + v('Toque', 'Toquen') + ' «' + sup.scan + '», ' + v('apunte', 'apunten') + ' al código QR del carnet de cada estudiante y ' + v('verifique', 'verifiquen') + ' que la foto del carnet corresponda al estudiante.');
      L.push('3. Si un carnet no se puede escanear, ' + v('escriba', 'escriban') + ' los 9 dígitos en el campo «' + sup.idLabel + '» que está debajo de la cámara.');
      L.push('4. Si lo desea, ' + v('abra', 'abran') + ' la pestaña «' + sup.tabs.qr + '» para mostrar el código y que los estudiantes se registren ellos mismos.');
      L.push('5. Si un estudiante pertenece a otra aula, la aplicación lo advertirá: ' + v('indíquele', 'indíquenle') + ' su aula asignada. Aun así se lo puede registrar.', '');
      L.push('La aplicación funciona sin conexión; los registros se envían automáticamente.', '');
      L.push('DURANTE Y DESPUÉS DE LA PRUEBA');
      L.push('• Los estudiantes pueden retirarse cuando hayan terminado su prueba.');
      L.push('• Los estudiantes NO pueden llevarse el ejemplar de la prueba. Al finalizar, ' + v('recoja', 'recojan') + ' tanto las hojas de respuesta como los ejemplares de la prueba.');
      L.push('• ' + v('Coloque', 'Coloquen') + ' las hojas de respuesta en el sobre manila, y ' + v('entregue', 'entreguen') + ' el sobre y los ejemplares en el mismo lugar donde ' + v('los retiró', 'los retiraron') + '.', '');
      L.push(v('Si tiene alguna consulta o se presenta alguna eventualidad, puede', 'Si tienen alguna consulta o se presenta alguna eventualidad, pueden') +
        ' responder a este correo' + (x.contact ? ' o escribir por WhatsApp:\n' + x.contact : '.'), '');
      L.push('Muchas gracias por su tiempo y colaboración.', '', 'Saludos cordiales,');
      if (x.signature) L.push('', x.signature);
      return L.join('\n');
    }
  }
};
