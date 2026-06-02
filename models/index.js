import sequelize from '.config.js';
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

let associationsInitialized = false; 

export function initializeAssociations(){
    if(associationsInitialized){
        return;
    }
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



export async function connectDatabase(){
    try{
        initializeAssociations();
        await sequelize.authenticate();
        console.log('[+] Conexion a bd establecida');

        await sequelize.sync({alter:true});
        console.log('[+] Sincronizado de modelos');
    }catch(error){
        console.error('[+] Error en la conexion a la bd', error);
        throw error;
    }

}