import { DataTypes, Model } from 'sequelize';
import sequelize from "./config.js";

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
            type: DataTypes.ENUM('new_follower', 'new_comment', 'new_rating', 'image_interest'),
            allowNull: false
        },

        // Usuario que generó la acción (quien comentó, valoró, siguió, etc.)
        actor_id: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: { model: 'user', key: 'id' }
        },

        reference_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        },

        status: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false // false = no leída
        },

    },

    {
        sequelize, 
        modelName: 'Notification', 
        tableName: 'notification',
        createdAt: true, 
        updatedAt: true,  
        underscored: true
    },

);

export default Notification;