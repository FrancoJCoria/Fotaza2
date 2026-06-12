import {
  connectDatabase,
  User,
  Role,
  Tag,
  Publication,
  Image,
  Comment,
} from '../models/index.js';

async function runSeed() {
  try {
    await connectDatabase();
    console.log('⏳ Iniciando la carga de datos iniciales (Seeding)...');

    // ─── 1. ROLES ──────────────────────────────────────────────────────────────
    const [roleValidador] = await Role.findOrCreate({ where: { nombre: 'validador' } });
    const [roleUser]      = await Role.findOrCreate({ where: { nombre: 'user' } });
    console.log('✔ Roles creados');

    // ─── 2. USUARIOS ──────────────────────────────────────────────────────────
    // Un usuario por cada rol disponible.
    // Las contraseñas se hashean automáticamente por el hook beforeSave del modelo User.

    const [validador] = await User.findOrCreate({
      where: { email: 'admin@fotaza.com' },
      defaults: {
        username: 'admin_fotaza',
        name: 'Administrador Fotaza',
        password: 'admin123',
        active: true,
        roleId: roleValidador.id,
      },
    });

    const [usuario1] = await User.findOrCreate({
      where: { email: 'usuario1@fotaza.com' },
      defaults: {
        username: 'sofia_fotos',
        name: 'Sofía Ramírez',
        password: 'usuario123',
        active: true,
        roleId: roleUser.id,
      },
    });

    const [usuario2] = await User.findOrCreate({
      where: { email: 'usuario2@fotaza.com' },
      defaults: {
        username: 'martin_lens',
        name: 'Martín González',
        password: 'usuario123',
        active: true,
        roleId: roleUser.id,
      },
    });

    const [usuario3] = await User.findOrCreate({
      where: { email: 'usuario3@fotaza.com' },
      defaults: {
        username: 'luna_click',
        name: 'Luna Herrera',
        password: 'usuario123',
        active: true,
        roleId: roleUser.id,
      },
    });

    console.log('✔ Usuarios creados');

    // ─── 3. TAGS ───────────────────────────────────────────────────────────────
    const nombresTags = [
      'Paisajes', 'Arquitectura', 'Naturaleza', 'Retratos',
      'Nocturna', 'Urbano', 'Animales', 'Macro',
    ];
    const tags = {};
    for (const nombre of nombresTags) {
      const [tag] = await Tag.findOrCreate({ where: { name: nombre } });
      tags[nombre] = tag;
    }
    console.log('✔ Tags creados');

    // ─── 4. PUBLICACIONES CON IMÁGENES ────────────────────────────────────────
    // Usamos URLs de Picsum Photos (imágenes reales, sin necesitar Cloudinary)
    // El campo public_id es el identificador de Cloudinary — en seed usamos un placeholder descriptivo.

    const pubsData = [
      {
        title: 'Atardecer en la montaña',
        description: 'Una vista increíble desde los Andes al caer el sol.',
        status: 'active',
        active_comments: true,
        userId: usuario1.id,
        tags: ['Paisajes', 'Naturaleza'],
        images: [
          { url: 'https://picsum.photos/seed/mountain1/800/600', public_id: 'seed/mountain1', licence: false },
          { url: 'https://picsum.photos/seed/mountain2/800/600', public_id: 'seed/mountain2', licence: true  },
        ],
      },
      {
        title: 'Calles de Buenos Aires',
        description: 'El encanto arquitectónico del microcentro porteño.',
        status: 'active',
        active_comments: true,
        userId: usuario1.id,
        tags: ['Urbano', 'Arquitectura'],
        images: [
          { url: 'https://picsum.photos/seed/bsas1/800/600', public_id: 'seed/bsas1', licence: false },
        ],
      },
      {
        title: 'Bosque en otoño',
        description: 'Los colores del otoño en la Patagonia.',
        status: 'active',
        active_comments: true,
        userId: usuario2.id,
        tags: ['Naturaleza', 'Paisajes'],
        images: [
          { url: 'https://picsum.photos/seed/forest1/800/600', public_id: 'seed/forest1', licence: false },
          { url: 'https://picsum.photos/seed/forest2/800/600', public_id: 'seed/forest2', licence: false },
        ],
      },
      {
        title: 'Retrato urbano',
        description: 'Fotografía de calle en el barrio de San Telmo.',
        status: 'active',
        active_comments: false,
        userId: usuario2.id,
        tags: ['Retratos', 'Urbano'],
        images: [
          { url: 'https://picsum.photos/seed/portrait1/800/600', public_id: 'seed/portrait1', licence: true },
        ],
      },
      {
        title: 'Macro de flora',
        description: 'Detalles increíbles de una flor silvestre.',
        status: 'active',
        active_comments: true,
        userId: usuario3.id,
        tags: ['Macro', 'Naturaleza'],
        images: [
          { url: 'https://picsum.photos/seed/macro1/800/600', public_id: 'seed/macro1', licence: false },
        ],
      },
      {
        title: 'Noche en la ciudad',
        description: 'Luces y sombras de la ciudad después de medianoche.',
        status: 'active',
        active_comments: true,
        userId: usuario3.id,
        tags: ['Nocturna', 'Urbano'],
        images: [
          { url: 'https://picsum.photos/seed/night1/800/600', public_id: 'seed/night1', licence: false },
          { url: 'https://picsum.photos/seed/night2/800/600', public_id: 'seed/night2', licence: true  },
        ],
      },
      {
        title: 'Fauna silvestre',
        description: 'Aves del litoral argentino en su hábitat natural.',
        status: 'under_review',
        active_comments: true,
        userId: usuario1.id,
        tags: ['Animales', 'Naturaleza'],
        images: [
          { url: 'https://picsum.photos/seed/animals1/800/600', public_id: 'seed/animals1', licence: false },
        ],
      },
    ];

    const publicaciones = [];
    for (const data of pubsData) {
      const [pub, created] = await Publication.findOrCreate({
        where: { title: data.title, user_id: data.userId },
        defaults: {
          description: data.description,
          status: data.status,
          active_comments: data.active_comments,
          user_id: data.userId,
        },
      });

      if (created) {
        // Asociar tags
        const tagInstances = data.tags.map((t) => tags[t]).filter(Boolean);
        await pub.setTags(tagInstances);

        // Crear imágenes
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
    }
    console.log('✔ Publicaciones e imágenes creadas');

    // ─── 5. COMENTARIOS ────────────────────────────────────────────────────────
    const comentariosData = [
      { content: '¡Hermosa toma! Los colores son increíbles.', userId: usuario2.id, pubIndex: 0 },
      { content: 'Me encanta la composición de esta foto.', userId: usuario3.id, pubIndex: 0 },
      { content: 'Muy buen enfoque, ¿qué cámara usaste?', userId: usuario1.id, pubIndex: 2 },
      { content: 'El bokeh de esta foto es perfecto.', userId: usuario3.id, pubIndex: 4 },
      { content: 'Las luces nocturnas quedaron espectaculares.', userId: usuario1.id, pubIndex: 5 },
      { content: 'Buenos Aires siempre tan fotogénica.', userId: usuario2.id, pubIndex: 1 },
      { content: 'Qué paciencia tener para capturar esto.', userId: usuario1.id, pubIndex: 4 },
    ];

    for (const com of comentariosData) {
      const pub = publicaciones[com.pubIndex];
      if (!pub || !pub.active_comments) continue;
      await Comment.findOrCreate({
        where: {
          content: com.content,
          user_id: com.userId,
          publication_id: pub.id,
        },
        defaults: {
          content: com.content,
          user_id: com.userId,
          publication_id: pub.id,
        },
      });
    }
    console.log('✔ Comentarios creados');

    console.log('\n✅ Base de datos inicializada y sembrada con éxito.\n');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error durante la inicialización de la base de datos:', error);
    process.exit(1);
  }
}

runSeed();