import {
  connectDatabase,
  User,
  Role,
  Tag,
  Publication,
  Image,
  Comment,
  Rating,
  PublicationReport,
  CommentReport,
  Notification,
  Message,
  Collection,
} from '../models/index.js';

/**
 * Seed completo para demostrar TODOS los flujos TPI:
 * - roles y login
 * - publicaciones multi-imagen, tags, licencia/marca de agua
 * - comentarios, cierre de comentarios, denuncia de comentarios
 * - ratings por imagen sin auto-voto
 * - denuncias de publicación y moderación (including under_review y banned)
 * - favoritos/colecciones privadas
 * - follows y feed "siguiendo"
 * - notificaciones de los 4 tipos
 * - mensajería privada por "me interesa"
 * - búsqueda combinable (autor/tag/licencia)
 *
 * El seed es idempotente: usa findOrCreate por claves naturales.
 */
async function runSeed() {
  try {
    await connectDatabase();
    console.log('⏳ Iniciando carga completa de datos TPI (Seeding)...');

    // ─── 1. ROLES ──────────────────────────────────────────────────────────────
    const [roleValidador] = await Role.findOrCreate({ where: { nombre: 'validador' } });
    const [roleUser]      = await Role.findOrCreate({ where: { nombre: 'user' } });
    console.log('✔ Roles creados');

    // ─── 2. USUARIOS POR ROL Y PARA CADA FLUJO ─────────────────────────────────
    const userDefs = [
      {
        email: 'admin@fotaza.com',
        username: 'admin_fotaza',
        name: 'Administrador Fotaza',
        password: 'admin123',
        active: true,
        roleId: roleValidador.id,
      },
      {
        email: 'usuario1@fotaza.com',
        username: 'sofia_fotos',
        name: 'Sofía Ramírez',
        password: 'usuario123',
        active: true,
        roleId: roleUser.id,
      },
      {
        email: 'usuario2@fotaza.com',
        username: 'martin_lens',
        name: 'Martín González',
        password: 'usuario123',
        active: true,
        roleId: roleUser.id,
      },
      {
        email: 'usuario3@fotaza.com',
        username: 'luna_click',
        name: 'Luna Herrera',
        password: 'usuario123',
        active: true,
        roleId: roleUser.id,
      },
      {
        email: 'camila@fotaza.com',
        username: 'camila_lente',
        name: 'Camila Torres',
        password: 'camila123',
        active: true,
        roleId: roleUser.id,
      },
      {
        email: 'nico@fotaza.com',
        username: 'nico_noche',
        name: 'Nicolás Díaz',
        password: 'nico1234',
        active: true,
        roleId: roleUser.id,
      },
      {
        // Usuario de ejemplo con 3 publicaciones dadas de baja => inactivo.
        email: 'inactivo@fotaza.com',
        username: 'usuario_inactivo',
        name: 'Usuario Inactivo Demo',
        password: 'inactivo123',
        active: false,
        roleId: roleUser.id,
      },
    ];

    const users = {};
    for (const def of userDefs) {
      const [user] = await User.findOrCreate({
        where: { email: def.email },
        defaults: def,
      });
      users[def.username] = user;
    }
    console.log('✔ Usuarios creados');

    // ─── 3. TAGS ───────────────────────────────────────────────────────────────
    const nombresTags = [
      'Paisajes', 'Arquitectura', 'Naturaleza', 'Retratos',
      'Nocturna', 'Urbano', 'Animales', 'Macro', 'Viajes', 'Bodegones',
    ];
    const tags = {};
    for (const nombre of nombresTags) {
      const [tag] = await Tag.findOrCreate({ where: { name: nombre } });
      tags[nombre] = tag;
    }
    console.log('✔ Tags creados');

    // ─── 4. PUBLICACIONES CON IMÁGENES ────────────────────────────────────────
    const pubsData = [
      {
        title: 'Atardecer en la montaña',
        description: 'Una vista increíble desde los Andes al caer el sol.',
        status: 'active',
        active_comments: true,
        user: 'sofia_fotos',
        tags: ['Paisajes', 'Naturaleza', 'Viajes'],
        images: [
          { public_id: 'seed/mountain1', url: 'https://picsum.photos/seed/mountain1/800/600', licence: true },
          { public_id: 'seed/mountain2', url: 'https://picsum.photos/seed/mountain2/800/600', licence: false },
        ],
      },
      {
        title: 'Calles de Buenos Aires',
        description: 'El encanto arquitectónico del microcentro porteño.',
        status: 'active',
        active_comments: true,
        user: 'sofia_fotos',
        tags: ['Urbano', 'Arquitectura', 'Viajes'],
        images: [
          { public_id: 'seed/bsas1', url: 'https://picsum.photos/seed/bsas1/800/600', licence: false },
          { public_id: 'seed/bsas2', url: 'https://picsum.photos/seed/bsas2/800/600', licence: true },
        ],
      },
      {
        title: 'Bosque en otoño',
        description: 'Los colores del otoño en la Patagonia.',
        status: 'active',
        active_comments: true,
        user: 'martin_lens',
        tags: ['Naturaleza', 'Paisajes'],
        images: [{ public_id: 'seed/forest1', url: 'https://picsum.photos/seed/forest1/800/600', licence: false }],
      },
      {
        title: 'Retrato urbano',
        description: 'Fotografía de calle en el barrio de San Telmo.',
        status: 'active',
        active_comments: false, // flujo de comentarios cerrados
        user: 'martin_lens',
        tags: ['Retratos', 'Urbano'],
        images: [{ public_id: 'seed/portrait1', url: 'https://picsum.photos/seed/portrait1/800/600', licence: true }],
      },
      {
        title: 'Macro de flora',
        description: 'Detalles increíbles de una flor silvestre.',
        status: 'active',
        active_comments: true,
        user: 'luna_click',
        tags: ['Macro', 'Naturaleza', 'Bodegones'],
        images: [{ public_id: 'seed/macro1', url: 'https://picsum.photos/seed/macro1/800/600', licence: false }],
      },
      {
        title: 'Noche en la ciudad',
        description: 'Luces y sombras de la ciudad después de medianoche.',
        status: 'active',
        active_comments: true,
        user: 'nico_noche',
        tags: ['Nocturna', 'Urbano'],
        images: [
          { public_id: 'seed/night1', url: 'https://picsum.photos/seed/night1/800/600', licence: true },
          { public_id: 'seed/night2', url: 'https://picsum.photos/seed/night2/800/600', licence: false },
        ],
      },
      {
        title: 'Fauna silvestre',
        description: 'Aves del litoral argentino en su hábitat natural.',
        status: 'under_review', // 4 denuncias pendientes => cola de moderación
        active_comments: true,
        user: 'sofia_fotos',
        tags: ['Animales', 'Naturaleza'],
        images: [{ public_id: 'seed/animals1', url: 'https://picsum.photos/seed/animals1/800/600', licence: false }],
      },
      {
        title: 'Paisaje con marca de agua',
        description: 'Ejemplo de imagen protegida con licencia y marca de agua.',
        status: 'active',
        active_comments: true,
        user: 'camila_lente',
        tags: ['Paisajes', 'Viajes'],
        images: [{ public_id: 'seed/watermark1', url: 'https://picsum.photos/seed/watermark1/800/600', licence: true }],
      },
      {
        title: 'Arquitectura moderna',
        description: 'Edificio contemporáneo con líneas limpias.',
        status: 'active',
        active_comments: true,
        user: 'camila_lente',
        tags: ['Arquitectura', 'Urbano'],
        images: [{ public_id: 'seed/arch1', url: 'https://picsum.photos/seed/arch1/800/600', licence: false }],
      },
      {
        title: 'Publicación bloqueada por denuncias',
        description: 'Esta publicación fue dada de baja por el validador.',
        status: 'blocked',
        active_comments: true,
        user: 'usuario_inactivo',
        tags: ['Otro'],
        images: [{ public_id: 'seed/blocked1', url: 'https://picsum.photos/seed/blocked1/800/600', licence: false }],
      },
      {
        title: 'Publicación bloqueada 2',
        description: 'Segunda publicación dada de baja del usuario inactivo.',
        status: 'blocked',
        active_comments: true,
        user: 'usuario_inactivo',
        tags: ['Otros'],
        images: [{ public_id: 'seed/blocked2', url: 'https://picsum.photos/seed/blocked2/800/600', licence: false }],
      },
      {
        title: 'Publicación bloqueada 3',
        description: 'Tercera publicación dada de baja: el autor queda inactivo.',
        status: 'blocked',
        active_comments: true,
        user: 'usuario_inactivo',
        tags: ['Otros'],
        images: [{ public_id: 'seed/blocked3', url: 'https://picsum.photos/seed/blocked3/800/600', licence: false }],
      },
    ];

    const publicaciones = [];
    const publicacionesByTitle = {};
    for (const data of pubsData) {
      const [pub, created] = await Publication.findOrCreate({
        where: { title: data.title, user_id: users[data.user].id },
        defaults: {
          description: data.description,
          status: data.status,
          active_comments: data.active_comments,
          user_id: users[data.user].id,
        },
      });

      if (created) {
        const tagInstances = data.tags.map((t) => tags[t]).filter(Boolean);
        await pub.setTags(tagInstances);

        for (const imgData of data.images) {
          await Image.findOrCreate({
            where: { public_id: imgData.public_id },
            defaults: {
              url: imgData.url,
              public_id: imgData.public_id,
              licence: imgData.licence,
              publication_id: pub.id,
            },
          });
        }
      }

      publicaciones.push(pub);
      publicacionesByTitle[data.title] = pub;
    }
    console.log('✔ Publicaciones e imágenes creadas');

    // ─── 5. COMENTARIOS (INCLUYE COMENTARIOS DENUNCIADOS) ─────────────────────
    const comentariosData = [
      { content: '¡Hermosa toma! Los colores son increíbles.', user: 'martin_lens', title: 'Atardecer en la montaña' },
      { content: 'Me encanta la composición de esta foto.', user: 'luna_click', title: 'Atardecer en la montaña' },
      { content: 'Muy buen enfoque, ¿qué cámara usaste?', user: 'sofia_fotos', title: 'Bosque en otoño' },
      { content: 'El bokeh de esta foto es perfecto.', user: 'luna_click', title: 'Macro de flora' },
      { content: 'Las luces nocturnas quedaron espectaculares.', user: 'sofia_fotos', title: 'Noche en la ciudad' },
      { content: 'Buenos Aires siempre tan fotogénica.', user: 'martin_lens', title: 'Calles de Buenos Aires' },
      { content: 'Qué paciencia tener para capturar esto.', user: 'sofia_fotos', title: 'Macro de flora' },
      { content: 'Comentario denunciado por spam.', user: 'nico_noche', title: 'Paisaje con marca de agua' },
    ];

    const comentarios = {};
    for (const com of comentariosData) {
      const pub = publicacionesByTitle[com.title];
      if (!pub || !pub.active_comments) continue;
      const [comment] = await Comment.findOrCreate({
        where: {
          content: com.content,
          user_id: users[com.user].id,
          publication_id: pub.id,
        },
        defaults: {
          content: com.content,
          user_id: users[com.user].id,
          publication_id: pub.id,
        },
      });
      comentarios[com.content] = comment;
    }
    console.log('✔ Comentarios creados');

    // ─── 6. RATINGS POR IMAGEN (SIN AUTO-VOTO, UN VOTO POR USUARIO/IMAGEN) ────
    const ratingsData = [
      { image: 'seed/mountain1', user: 'martin_lens', score: 5 },
      { image: 'seed/mountain1', user: 'luna_click', score: 4 },
      { image: 'seed/mountain2', user: 'camila_lente', score: 5 },
      { image: 'seed/forest1', user: 'luna_click', score: 5 },
      { image: 'seed/forest1', user: 'camila_lente', score: 3 },
      { image: 'seed/night1', user: 'luna_click', score: 4 },
      { image: 'seed/night1', user: 'martin_lens', score: 5 },
      { image: 'seed/macro1', user: 'martin_lens', score: 4 },
      { image: 'seed/watermark1', user: 'martin_lens', score: 5 },
    ];
    for (const r of ratingsData) {
      const image = await Image.findOne({ where: { public_id: r.image } });
      if (!image) continue;
      const authorId = (await Publication.findByPk(image.publication_id))?.user_id;
      if (authorId === users[r.user]?.id) continue;
      await Rating.findOrCreate({
        where: { user_id: users[r.user].id, image_id: image.id },
        defaults: { user_id: users[r.user].id, image_id: image.id, score: r.score },
      });
    }
    console.log('✔ Valoraciones creadas');

    // ─── 7. DENUNCIAS DE PUBLICACIÓN ( > 3 => under_review ) ───────────────────
    const reportTargets = [
      {
        title: 'Fauna silvestre',
        reports: [
          { user: 'martin_lens', reason: 'copyright', description: 'Posible imagen con copyright ajeno.' },
          { user: 'luna_click', reason: 'other', description: 'Solicitud de revisión de procedencia.' },
          { user: 'camila_lente', reason: 'spam', description: 'Contenido repetido en otras publicaciones.' },
          { user: 'nico_noche', reason: 'inappropiate_content', description: 'Revisar contenido de la publicación.' },
        ],
      },
      {
        title: 'Arquitectura moderna',
        reports: [
          { user: 'luna_click', reason: 'other', description: 'Reporte individual para probar flujo.' },
        ],
      },
    ];
    for (const target of reportTargets) {
      const pub = publicacionesByTitle[target.title];
      if (!pub) continue;
      for (const rep of target.reports) {
        await PublicationReport.findOrCreate({
          where: { publication_id: pub.id, user_id: users[rep.user].id },
          defaults: {
            publication_id: pub.id,
            user_id: users[rep.user].id,
            reason: rep.reason,
            description: rep.description,
            status: 'pending',
          },
        });
      }
    }
    console.log('✔ Denuncias de publicación creadas');

    // ─── 8. DENUNCIAS DE COMENTARIOS ───────────────────────────────────────────
    const comentarioDenunciado = comentarios['Comentario denunciado por spam.'];
    if (comentarioDenunciado) {
      await CommentReport.findOrCreate({
        where: { comment_id: comentarioDenunciado.id, user_id: users['camila_lente'].id },
        defaults: {
          comment_id: comentarioDenunciado.id,
          user_id: users['camila_lente'].id,
          reason: 'spam',
          description: 'Comentario de spam en la publicación.',
          status: 'pending',
        },
      });
      await CommentReport.findOrCreate({
        where: { comment_id: comentarioDenunciado.id, user_id: users['sofia_fotos'].id },
        defaults: {
          comment_id: comentarioDenunciado.id,
          user_id: users['sofia_fotos'].id,
          reason: 'inappropiate_language',
          description: 'Lenguaje inapropiado.',
          status: 'pending',
        },
      });
    }
    console.log('✔ Denuncias de comentarios creadas');

    // ─── 9. FOLLOWS (PARA /following Y NOTIFICACIONES) ─────────────────────────
    const [meSofia, createdSofia] = await User.findOrCreate({
      where: { email: 'usuario1@fotaza.com' },
    });
    if (createdSofia) {
      await meSofia.addFollowing([users['martin_lens'], users['nico_noche']]);
    }
    // Asegurar seguidores desde otros usuarios (idempotente)
    await users['martin_lens'].addFollowing([users['sofia_fotos']]);
    await users['luna_click'].addFollowing([users['sofia_fotos']]);
    await users['camila_lente'].addFollowing([users['sofia_fotos'], users['nico_noche']]);
    console.log('✔ Seguimientos creados');

    // ─── 10. FAVORITOS Y COLECCIONES PRIVADAS ──────────────────────────────────
    for (const username of ['sofia_fotos', 'martin_lens', 'luna_click', 'camila_lente']) {
      const user = users[username];
      const [favorites] = await Collection.findOrCreate({
        where: { user_id: user.id, type: 'favorites' },
        defaults: { title: 'Mis Favoritos', user_id: user.id, type: 'favorites', status: 'private' },
      });
      if (favorites && !(await favorites.hasPublication(publicacionesByTitle['Noche en la ciudad']))) {
        await favorites.addPublication(publicacionesByTitle['Noche en la ciudad']);
      }
    }

    const [colInspiracion] = await Collection.findOrCreate({
      where: { user_id: users['sofia_fotos'].id, title: 'Inspiración urbana' },
      defaults: { title: 'Inspiración urbana', user_id: users['sofia_fotos'].id, type: 'custom', status: 'private' },
    });
    if (colInspiracion) {
      await colInspiracion.addPublication(publicacionesByTitle['Calles de Buenos Aires']);
      await colInspiracion.addPublication(publicacionesByTitle['Noche en la ciudad']);
    }
    console.log('✔ Colecciones y favoritos creados');

    // ─── 11. NOTIFICACIONES DE LOS 4 TIPOS ─────────────────────────────────────
    const notificacionesData = [
      {
        user: 'sofia_fotos', actor: 'martin_lens', type: 'new_follower',
        content: '@martin_lens comenzó a seguirte.', reference: users['martin_lens'].id, status: false,
      },
      {
        user: 'sofia_fotos', actor: 'martin_lens', type: 'new_comment',
        content: '@martin_lens comentó tu publicación.', reference: publicacionesByTitle['Atardecer en la montaña'].id, status: false,
      },
      {
        user: 'sofia_fotos', actor: 'luna_click', type: 'new_rating',
        content: '@luna_click valoró una de tus imágenes.', reference: publicacionesByTitle['Atardecer en la montaña'].id, status: true,
      },
      {
        user: 'sofia_fotos', actor: 'nico_noche', type: 'image_interest',
        content: '@nico_noche está interesado en adquirir una de tus imágenes.', reference: publicacionesByTitle['Atardecer en la montaña'].id, status: false,
      },
      {
        user: 'martin_lens', actor: 'sofia_fotos', type: 'new_follower',
        content: '@sofia_fotos comenzó a seguirte.', reference: users['sofia_fotos'].id, status: false,
      },
    ];
    for (const n of notificacionesData) {
      await Notification.findOrCreate({
        where: {
          user_id: users[n.user].id,
          actor_id: users[n.actor].id,
          type: n.type,
          reference_id: n.reference,
          content: n.content,
        },
        defaults: {
          user_id: users[n.user].id,
          actor_id: users[n.actor].id,
          type: n.type,
          reference_id: n.reference,
          content: n.content,
          status: n.status,
        },
      });
    }
    console.log('✔ Notificaciones creadas');

    // ─── 12. MENSAJES PRIVADOS (FLUJO "ME INTERESA") ───────────────────────────
    const mensajesData = [
      {
        sender: 'nico_noche', receiver: 'sofia_fotos', status: false,
        content: 'Hola Sofía, me interesa "Atardecer en la montaña". ¿Podemos hablar sobre la imagen?',
      },
      {
        sender: 'sofia_fotos', receiver: 'nico_noche', status: true,
        content: 'Hola Nicolás, sí. ¿Qué necesitás saber?',
      },
      {
        sender: 'nico_noche', receiver: 'sofia_fotos', status: false,
        content: '¿La imagen con licencia incluye archivo sin marca de agua?',
      },
      {
        sender: 'martin_lens', receiver: 'camila_lente', status: false,
        content: 'Hola Camila, me interesa tu publicación "Arquitectura moderna".',
      },
    ];
    for (const m of mensajesData) {
      await Message.findOrCreate({
        where: {
          sender_id: users[m.sender].id,
          receiver_id: users[m.receiver].id,
          content: m.content,
        },
        defaults: {
          sender_id: users[m.sender].id,
          receiver_id: users[m.receiver].id,
          content: m.content,
          status: m.status,
        },
      });
    }
    console.log('✔ Mensajes creados');

    console.log('\n✅ Base de datos inicializada con datos TPI de prueba.\n');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error durante la inicialización de la base de datos:', error);
    process.exit(1);
  }
}

runSeed();
