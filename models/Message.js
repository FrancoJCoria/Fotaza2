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
        sequelize, // necesario para conectarse a la bd
        modelName: 'Message', // nombre del modelo
        tableName: 'message', // nombre de la tabla
        createdAt: true, // cada vez que crea un usuario coloca la fecha de creacion
        updatedAt: true,  // cada vez que se actualiza un usuario se coloca la fecha de actualizacion
        paranoid: true, // crea deleted_at y hace borrado logico
        underscored: true
    },

);

export default Message;