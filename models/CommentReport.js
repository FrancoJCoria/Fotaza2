import { DataTypes, Model } from 'sequelize';
import sequelize from "../config/database.js";

class CommentReport extends Model { }

CommentReport.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
            allowNull: false
        },

        reason: {
            type: DataTypes.ENUM('spam', 'inappropiate_language', 'other'),
            allowNull: false,
            unique: true
        },

        description: {
            type: DataTypes.STRING(255),
            allowNull: false
        },


        status: {
            type: DataTypes.ENUM('pending','approved','dismissed'),
            allowNull: false,
            defaultValue:'pending'
        }
    },

    {
        sequelize, // necesario para conectarse a la bd
        modelName: 'CommentReport', // nombre del modelo
        tableName: 'comment_report', // nombre de la tabla
        createdAt: true, // cada vez que crea un usuario coloca la fecha de creacion
        updatedAt: true,  // cada vez que se actualiza un usuario se coloca la fecha de actualizacion
        underscored: true
    },

);

export default CommentReport;