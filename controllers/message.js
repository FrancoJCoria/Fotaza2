import { Op } from 'sequelize';
import { Message, User } from '../models/index.js';

export const getConversations = async (req, res) => {
  try {
    const userId = req.session.user.id;
    const messages = await Message.findAll({
      where: { [Op.or]: [{ sender_id: userId }, { receiver_id: userId }] },
      include: [
        { model: User, as: 'sender', attributes: ['id', 'username', 'name'] },
        { model: User, as: 'receiver', attributes: ['id', 'username', 'name'] },
      ],
      order: [['createdAt', 'DESC']],
    });

    const map = new Map();
    for (const m of messages) {
      const other = m.sender_id === userId ? m.receiver : m.sender;
      if (!other) continue;
      if (!map.has(other.id)) {
        map.set(other.id, { user: other, lastMessage: m });
      }
    }

    res.render('messages', { conversations: Array.from(map.values()), currentUser: req.session.user });
  } catch (error) {
    console.error('[-] Error al cargar conversaciones:', error);
    res.status(500).send('Error interno al cargar mensajes.');
  }
};

export const getConversation = async (req, res) => {
  try {
    const userId = req.session.user.id;
    const otherId = parseInt(req.params.userId, 10);
    if (userId === otherId) return res.redirect('/messages');

    const otherUser = await User.findByPk(otherId, { attributes: ['id', 'username', 'name'] });
    if (!otherUser) return res.status(404).send('Usuario no encontrado.');

    await Message.update(
      { status: true },
      { where: { sender_id: otherId, receiver_id: userId, status: false } }
    );

    const messages = await Message.findAll({
      where: {
        [Op.or]: [
          { sender_id: userId, receiver_id: otherId },
          { sender_id: otherId, receiver_id: userId },
        ],
      },
      include: [
        { model: User, as: 'sender', attributes: ['id', 'username', 'name'] },
      ],
      order: [['createdAt', 'ASC']],
    });

    res.render('conversation', { otherUser, messages, currentUser: req.session.user });
  } catch (error) {
    console.error('[-] Error al cargar conversación:', error);
    res.status(500).send('Error interno al cargar la conversación.');
  }
};

export const sendMessage = async (req, res) => {
  try {
    const senderId = req.session.user.id;
    const receiverId = parseInt(req.params.userId, 10);
    const content = (req.body.content || '').trim();
    if (!content) return res.redirect(`/messages/${receiverId}`);
    if (senderId === receiverId) return res.redirect('/messages');

    const receiver = await User.findByPk(receiverId);
    if (!receiver) return res.status(404).send('Usuario no encontrado.');

    await Message.create({ sender_id: senderId, receiver_id: receiverId, content, status: false });
    res.redirect(`/messages/${receiverId}`);
  } catch (error) {
    console.error('[-] Error al enviar mensaje:', error);
    res.status(500).send('Error interno al enviar mensaje.');
  }
};
