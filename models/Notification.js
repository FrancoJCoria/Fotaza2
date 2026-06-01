import { DataTypes, Model } from 'sequelize';
import sequelize from "../config/database.js";

class Notification extends Model { }

Notification.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
            allowNull: false
        },

        content: {
            type: DataTypes.STRING(255),
            allowNull: false
        },

        type: {
            type: DataTypes.ENUM('new_follower', 'new_comment', 'new,_rating', 'image_interest'),
            allowNull: false
        },

        status: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false
        },

    },

    {
        sequelize, // necesario para conectarse a la bd
        modelName: 'Notification', // nombre del modelo
        tableName: 'notification', // nombre de la tabla
        createdAt: true, // cada vez que crea un usuario coloca la fecha de creacion
        updatedAt: true,  // cada vez que se actualiza un usuario se coloca la fecha de actualizacion
        underscored: true
    },

);

export default Notification;