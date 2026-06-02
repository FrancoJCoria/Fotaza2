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
        sequelize, 
        modelName: 'Notification', 
        tableName: 'notification',
        createdAt: true, 
        updatedAt: true,  
        underscored: true
    },

);

export default Notification;