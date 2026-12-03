import { Publication, PublicationReport, User, Role, Image } from '../models/index.js';
import { parsePositiveInt } from '../helpers/validations.js';

async function getValidator(req, res) {
  const userId = req.session?.user?.id;
  if (!userId) return null;
  const user = await User.findByPk(userId, { include: [{ model: Role }] });
  if (!user || !user.Role || user.Role.nombre !== 'validador') return null;
  return user;
}

export const getModerationDashboard = async (req, res) => {
  try {
    const validator = await getValidator(req, res);
    if (!validator) return res.status(403).send('Acceso denegado: se requiere rol validador.');

    const reports = await PublicationReport.findAll({
      where: { status: 'pending' },
      include: [
        { model: Publication, as: 'publication', include: [{ model: User, as: 'author', attributes: ['id', 'username', 'name'] }, { model: Image, as: 'images' }] },
        { model: User, as: 'reporter', attributes: ['id', 'username'] },
      ],
      order: [['createdAt', 'DESC']],
    });

    // Agrupar por publicación
    const grouped = new Map();
    for (const r of reports) {
      const pub = r.publication;
      if (!pub) continue;
      if (!grouped.has(pub.id)) grouped.set(pub.id, { publication: pub, reports: [] });
      grouped.get(pub.id).reports.push(r);
    }

    // TPI: más de 3 denuncias => pasa a revisión del validador
    const items = Array.from(grouped.values()).filter(i => i.reports.length >= 4);
    res.render('moderation', { items, currentUser: req.session.user });
  } catch (error) {
    console.error('[-] Error en moderación:', error);
    res.status(500).send('Error interno en moderación.');
  }
};

export const dismissReports = async (req, res) => {
  try {
    const validator = await getValidator(req, res);
    if (!validator) return res.status(403).send('Acceso denegado.');

    const publicationId = parsePositiveInt(req.params.publicationId);
    if (!publicationId) return res.status(400).send('ID de publicación inválido.');

    await PublicationReport.update(
      { status: 'dismissed', validator_id: validator.id },
      { where: { publication_id: publicationId, status: 'pending' } }
    );
    await Publication.update({ status: 'active' }, { where: { id: publicationId } });
    res.redirect('/moderation');
  } catch (error) {
    console.error('[-] Error al desestimar denuncias:', error);
    res.status(500).send('Error interno.');
  }
};

export const banPublication = async (req, res) => {
  try {
    const validator = await getValidator(req, res);
    if (!validator) return res.status(403).send('Acceso denegado.');

    const publicationId = parsePositiveInt(req.params.publicationId);
    if (!publicationId) return res.status(400).send('ID de publicación inválido.');

    const publication = await Publication.findByPk(publicationId);
    if (!publication) return res.status(404).send('Publicación no encontrada.');

    await PublicationReport.update(
      { status: 'approved', validator_id: validator.id },
      { where: { publication_id: publicationId, status: 'pending' } }
    );
    await publication.update({ status: 'blocked' });

    const blockedCount = await Publication.count({ where: { user_id: publication.user_id, status: 'blocked' } });
    if (blockedCount >= 3) {
      await User.update({ active: false }, { where: { id: publication.user_id } });
    }

    res.redirect('/moderation');
  } catch (error) {
    console.error('[-] Error al dar de baja publicación:', error);
    res.status(500).send('Error interno.');
  }
};
