import sequelize from './config.js';
import User from './User.js';
import Publication from './Publication.js';
import PublicationReport from './PublicationReport.js';
import Comment from './Comment.js';
import CommentReport from './CommentReport.js';
import Image from './Image.js';
import Rating from './Rating.js';
import Message from './Message.js';
import Notification from './Notification.js';
import Collection from './Collection.js';
import Tag from './Tag.js';
import Role from './Role.js';

let associationsInitialized = false;

export function initializeAssociations() {
    if (associationsInitialized) {
        return;
    }


    //  ASOCIACIONES DE USER 

    //Con Publicaciones (1:N)
    User.hasMany(Publication, {
        foreignKey: 'user_id',
        as: 'publications',
        onDelete: 'CASCADE'
    });

    //Con Seguidores (N:M)
    User.belongsToMany(User, {
        through: 'user_follower',
        as: 'following',
        foreignKey: 'follower_id',
        otherKey: 'following_id'
    });

    User.belongsToMany(User, {
        through: 'user_follower',
        as: 'followers',
        foreignKey: 'following_id',
        otherKey: 'follower_id'
    });

    //Con Reportes de Publicaciones (1:N) - El usuario que denuncia la publicación
    User.hasMany(PublicationReport, {
        foreignKey: 'user_id',
        as: 'created_publication_reports'
    });

    //Con Comentarios (1:N) - El usuario que escribe el comentario
    User.hasMany(Comment, {
        foreignKey: 'user_id',
        as: 'comments',
        onDelete: 'CASCADE'
    });

    //Con Reportes de Comentarios (1:N) - El usuario que denuncia el comentario
    User.hasMany(CommentReport, {
        foreignKey: 'user_id',
        as: 'created_comment_reports'
    });

    //Con Valoraciones (N:M a través de Rating) - El usuario vota imágenes
    User.belongsToMany(Image, {
        through: Rating,
        foreignKey: 'user_id',
        as: 'rated_images'
    });

    //Con Mensajería (1:N) - El usuario envía y recibe mensajes
    User.hasMany(Message, {
        foreignKey: 'sender_id',
        as: 'sent_messages'
    });

    User.hasMany(Message, {
        foreignKey: 'receiver_id',
        as: 'received_messages'
    });

    //Con Notificaciones (1:N) - El usuario que recibe la alerta (ej: cuando le interesa una imagen)
    User.hasMany(Notification, {
        foreignKey: 'user_id',
        as: 'notifications',
        onDelete: 'CASCADE'
    });


    //Con Colecciones (1:N) - El usuario dueño de las carpetas/colecciones
    User.hasMany(Collection, {
        foreignKey: 'user_id',
        as: 'collections',
        onDelete: 'CASCADE'
    });

    //Con Moderación (1:N) - El Validador/Admin que resuelve los reportes
    User.hasMany(PublicationReport, {
        foreignKey: 'validator_id',
        as: 'moderaed_publication_reports'
    });

    User.hasMany(CommentReport, {
        foreignKey: 'validator_id',
        as: 'moderated_comment_reports'
    });
    



    // --- ASOCIACIONES DEL MODELO PUBLICATION ---

    //Una Publicación pertenece a un Usuario (Autor)
    Publication.belongsTo(User, {
        foreignKey: 'user_id',
        as: 'author'
    });

    //Una Publicación tiene muchas Imágenes (1:N)
    Publication.hasMany(Image, {
        foreignKey: 'publication_id',
        as: 'images',
        onDelete: 'CASCADE'
    });

    //Una Publicación tiene muchos Tags (N:M a través de tabla intermedia)
    Publication.belongsToMany(Tag, {
        through: 'publication_tag',
        foreignKey: 'publication_id',
        otherKey: 'tag_id',
        as: 'tags'
    });

    //Una Publicación tiene muchos Comentarios (1:N)
    Publication.hasMany(Comment, {
        foreignKey: 'publication_id',
        as: 'comments',
        onDelete: 'CASCADE'
    });

    //Una Publicación puede recibir muchos Reportes/Denuncias (1:N)
    Publication.hasMany(PublicationReport, {
        foreignKey: 'publication_id',
        as: 'reports',
        onDelete: 'CASCADE'
    });

    // --- ASOCIACIONES DEL MODELO IMAGE ---

    //Una Imagen pertenece a una Publicación específica (1:N)
    Image.belongsTo(Publication, {
        foreignKey: 'publication_id',
        as: 'publication'
    });

    //Una Imagen tiene muchas Valoraciones directas (1:N) — permite include({ model: Rating, as: 'ratings' })
    Image.hasMany(Rating, {
        foreignKey: 'image_id',
        as: 'ratings',
        onDelete: 'CASCADE'
    });

    //Una Imagen pertenece a muchos Usuarios que la calificaron (N:M a través de Rating)
    Image.belongsToMany(User, {
        through: Rating,
        foreignKey: 'image_id',
        otherKey: 'user_id',
        as: 'voters'
    });

    // --- ASOCIACIONES DEL MODELO COLLECTION ---

    //Una Colección pertenece a un Usuario (1:N)
    Collection.belongsTo(User, {
        foreignKey: 'user_id',
        as: 'owner'
    });

    //Una Colección tiene muchas Publicaciones guardadas (N:M a través de tabla intermedia)
    Collection.belongsToMany(Publication, {
        through: 'collection_publication',
        foreignKey: 'collection_id',
        otherKey: 'publication_id',
        as: 'publications'
    });

    // --- ASOCIACIONES DEL MODELO COMMENT ---

    //Un Comentario pertenece a una Publicación específica (1:N)
    Comment.belongsTo(Publication, {
        foreignKey: 'publication_id',
        as: 'publication'
    });

    //Un Comentario pertenece a un Usuario (el autor del texto) (1:N)
    Comment.belongsTo(User, {
        foreignKey: 'user_id',
        as: 'author'
    });

    //Un Comentario puede tener muchos Reportes/Denuncias (1:N)
    Comment.hasMany(CommentReport, {
        foreignKey: 'comment_id',
        as: 'reports',
        onDelete: 'CASCADE' // Si se borra el comentario de la BD, se limpian sus reportes
    });


    // --- ASOCIACIONES DEL MODELO PUBLICATIONREPORT ---
    PublicationReport.belongsTo(Publication, {
        foreignKey: 'publication_id',
        as: 'publication'
    });

    PublicationReport.belongsTo(User, {
        foreignKey: 'user_id',
        as: 'reporter'
    });

    PublicationReport.belongsTo(User, {
        foreignKey: { name: 'validator_id', allowNull: true },
        as: 'validator'
    });

    // --- ASOCIACIONES DEL MODELO COMMENTREPORT ---

    //Un Reporte pertenece a un Comentario específico (1:N)
    CommentReport.belongsTo(Comment, {
        foreignKey: 'comment_id',
        as: 'reported_comment'
    });

    //Un Reporte fue creado por un Usuario denunciante (1:N)
    CommentReport.belongsTo(User, {
        foreignKey: 'user_id',
        as: 'reporter'
    });

    //Un Reporte es revisado por un Usuario Validador (1:N)
    // Nota: Comienza en null (allowNull: true) hasta que un validador tome el caso
    CommentReport.belongsTo(User, {
        foreignKey: {
            name: 'validator_id',
            allowNull: true
        },
        as: 'validator'
    });

    // --- ASOCIACIONES DEL MODELO MESSAGE ---

    //Un Mensaje pertenece a un Usuario Emisor (el que lo manda) (1:N)
    Message.belongsTo(User, {
        foreignKey: 'sender_id',
        as: 'sender'
    });

    //Un Mensaje pertenece a un Usuario Receptor (el que lo recibe) (1:N)
    Message.belongsTo(User, {
        foreignKey: 'receiver_id',
        as: 'receiver'
    });

    // --- ASOCIACIONES DEL MODELO NOTIFICATION ---

    //Una Notificación pertenece a un Usuario específico (1:N)
    Notification.belongsTo(User, {
        foreignKey: 'user_id',
        as: 'receiver' // El destinatario que va a ver la notificación
    });

    //Una Notificación puede tener un actor (quien generó la acción)
    Notification.belongsTo(User, {
        foreignKey: 'actor_id',
        as: 'actor'
    });;


    // --- ASOCIACIONES DEL MODELO RATING ---

    //Una Valoración pertenece a una Imagen específica (1:N inverso)
    Rating.belongsTo(Image, {
        foreignKey: 'image_id',
        as: 'image'
    });

    //Una Valoración pertenece al Usuario que la emitió (1:N inverso)
    Rating.belongsTo(User, {
        foreignKey: 'user_id',
        as: 'voter'
    });

    // ---ASOCIACIONES DEL MODELO ROLE ---
    Role.hasMany(User, {foreignKey: 'roleId'});
    User.belongsTo(Role,{foreignKey: 'roleId'});

    associationsInitialized = true;
}


export async function connectDatabase() {
    try {
        initializeAssociations();
        await sequelize.authenticate();
        console.log('[+] Conexion a bd establecida');

        await sequelize.sync({ alter: true });
        console.log('[+] Sincronizado de modelos');
    } catch (error) {
        console.error('[+] Error en la conexion a la bd', error);
        throw error;
    }

}

export {
    User,
    Publication,
    PublicationReport,
    Comment,
    CommentReport,
    Image,
    Rating,
    Message,
    Notification,
    Collection,
    Tag,
    Role
};