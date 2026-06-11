import { connectDatabase, User, Role, Tag } from '../models/index.js';

async function runSeed() {
  try {
    // 1. Conectar y sincronizar la base de datos
    // connectDatabase ya hace sequelize.sync({ alter: true }) internamente
    await connectDatabase();
    console.log('⏳ Iniciando la carga de datos iniciales (Seeding)...');

    // 2. Crear los Roles necesarios
    // Usamos findOrCreate para no duplicarlos si ejecutas el script más de una vez
    const [roleValidador] = await Role.findOrCreate({ where: { nombre: 'validador' } });
    const [roleUser] = await Role.findOrCreate({ where: { nombre: 'user' } });

    // 3. Crear Usuarios de Prueba (Uno por cada rol, como pide el TPI)

    await User.findOrCreate({
      where: { email: 'validador@fotaza.com' },
      defaults: {
        username: 'validador_test',
        name: 'Validador de Contenido',
        password: 'password123',
        roleId: roleValidador.id
      }
    });

    await User.findOrCreate({
      where: { email: 'carlarodriguez@fotaza.com' },
      defaults: {
        username: 'carla2',
        name: 'Carla Rodriguez',
        password: 'carla123',
        roleId: roleUser.id
      }
    });

     await User.findOrCreate({
      where: { email: 'francocoria@fotaza.com' },
      defaults: {
        username: 'franco07',
        name: 'Franco Coria',
        password: 'franco123',
        roleId: roleUser.id
      }
    });


    // 4. Crear Etiquetas (Tags) por defecto para que la app no esté vacía
    const categorias = ['Paisajes', 'Arquitectura', 'Naturaleza', 'Retratos', 'Nocturna'];
    for (const cat of categorias) {
      await Tag.findOrCreate({ where: { name: cat } });
    }

    console.log('✅ Base de datos inicializada y sembrada con éxito.');
    process.exit(0); // Cierra el script exitosamente
    
  } catch (error) {
    console.error('❌ Error durante la inicialización de la base de datos:', error);
    process.exit(1); // Cierra el script con error
  }
}

// Ejecutar la función
runSeed();