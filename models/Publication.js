import { DataTypes, Model } from 'sequelize';
import sequelize from "../config/database.js";

class Publication extends Model { }

Publication.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
            allowNull: false
        },

        title: {
            type: DataTypes.STRING(100),
            allowNull: false
        },

        description: {
            type: DataTypes.STRING(255),
            allowNull: true
        },

        active_comments: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true
        },

        status: {
            type: DataTypes.ENUM('active', 'paused', 'under_review', 'blocked'),
            allowNull: false,
            defaultValue: 'active'
        }

    },

    {
        sequelize, // necesario para conectarse a la bd
        modelName: 'Publication', // nombre del modelo
        tableName: 'publication', // nombre de la tabla
        createdAt: true, // cada vez que crea una publicacion coloca la fecha de creacion
        updatedAt: true,  // cada vez que se actualiza una publicacion se coloca la fecha de actualizacion
        paranoid: true, // crea deleted_at y hace borrado logico
        underscored: true
    },

);

export default Publication;