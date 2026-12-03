import { Notification } from '../models/index.js';

const typeMessages = {
  new_comment: (actorName) => `@${actorName} comentó tu publicación.`,
  new_rating: (actorName) => `@${actorName} valoró una de tus imágenes.`,
  new_follower: (actorName) => `@${actorName} comenzó a seguirte.`,
  image_interest: (actorName) => `@${actorName} está interesado en adquirir una de tus imágenes.`,
};

export async function createNotification({ userId, actorId, type, referenceId = null }) {
  if (!userId || !actorId || userId === actorId) return null;
  const content = (typeMessages[type] ? typeMessages[type] : () => 'Tenés una nueva notificación.')(
    // actorName will be injected by caller via content override? easier pass actorUsername
    'usuario'
  );
  return Notification.create({
    user_id: userId,
    actor_id: actorId,
    type,
    reference_id: referenceId,
    content,
    status: false,
  });
}

export async function notifyUser({ userId, actorId, actorUsername, type, referenceId = null }) {
  if (!userId || !actorId || userId === actorId) return null;
  const makeContent = typeMessages[type] || (() => 'Tenés una nueva notificación.');
  return Notification.create({
    user_id: userId,
    actor_id: actorId,
    type,
    reference_id: referenceId,
    content: makeContent(actorUsername || 'usuario'),
    status: false,
  });
}
