import { Notification, User } from '../models/index.js';
import { parsePositiveInt } from '../helpers/validations.js';

export const getNotifications = async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    const notifications = await Notification.findAll({
      where: { user_id: userId },
      include: [{ model: User, as: 'actor', attributes: ['id', 'username', 'name'] }],
      order: [['createdAt', 'DESC']],
    });
    res.render('notifications', { notifications, currentUser: req.session.user });
  } catch (error) {
    console.error('[-] Error al cargar notificaciones:', error);
    res.status(500).send('Error interno al cargar notificaciones.');
  }
};

export const markNotificationRead = async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    const notificationId = parsePositiveInt(req.params.id);
    if (!notificationId) return res.status(400).send('ID de notificación inválido.');
    await Notification.update(
      { status: true },
      { where: { id: notificationId, user_id: userId } }
    );
    res.redirect('/notifications');
  } catch (error) {
    console.error('[-] Error al marcar notificación:', error);
    res.status(500).send('Error interno.');
  }
};

export const markAllNotificationsRead = async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    await Notification.update({ status: true }, { where: { user_id: userId, status: false } });
    res.redirect('/notifications');
  } catch (error) {
    console.error('[-] Error al marcar notificaciones:', error);
    res.status(500).send('Error interno.');
  }
};
