import { User } from '../models/index.js';
import sequelize from '../models/config.js';

export const toggleFollow = async (req, res) => {
  try {
    const { userId } = req.params; // ID del usuario al que se quiere seguir/dejar de seguir
    const targetUserId = parseInt(userId);
    
    // Capturamos el usuario logueado en la sesión actual
    const currentUserId = req.session?.user?.id; 

    // REGLA DEL TPI: Un usuario no puede seguirse a sí mismo
    if (currentUserId === targetUserId) {
      return res.status(400).send('No puedes seguirte a ti mismo.');
    }

    // Buscamos al usuario que realiza la acción
    const me = await User.findByPk(currentUserId);
    if (!me) {
      return res.status(404).send('Usuario de sesión no encontrado.');
    }

    // Verificamos si ya lo estamos siguiendo consultando la tabla intermedia
    // Sequelize provee métodos automáticos como has[Alias] para relaciones N:M
    const isFollowing = await me.hasFollowing(targetUserId);

    if (isFollowing) {
      // Si ya lo sigue, lo removemos (Unfollow)
      await me.removeFollowing(targetUserId);
      console.log(`[+] Usuario ID ${currentUserId} dejó de seguir a ID ${targetUserId}`);
    } else {
      // Si no lo sigue y para EVITAR duplicados, lo añadimos (Follow)
      await me.addFollowing(targetUserId);
      console.log(`[+] Usuario ID ${currentUserId} comenzó a seguir a ID ${targetUserId}`);
    }

    // Redirigimos al perfil del usuario afectado para refrescar los contadores
    // Nota: Como tu ruta original de perfil es /profile/:username, puedes redirigir allí
    res.redirect('back'); // Redirección rápida a la página de donde venía el cliente

  } catch (error) {
    console.error('Error en el sistema de followers:', error);
    res.status(500).send('Error interno al procesar el seguimiento.');
  }
};