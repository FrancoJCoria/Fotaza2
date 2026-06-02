import { DataTypes, Model } from 'sequelize';
import sequelize from "../config/database.js";

class Message extends Model { }

Message.init(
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



        status: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false
        },


    },

    {
        sequelize, 
        modelName: 'Message', 
        tableName: 'message', 
        createdAt: true, 
        updatedAt: true,  
        paranoid: true, 
        underscored: true
    },

);

export default Message;