import { DataTypes, Model } from 'sequelize';
import sequelize from "../config/database.js";

class Collection extends Model { }

Collection.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
            allowNull: false
        },

        title: {
            type: DataTypes.String(100),
            allowNull: false
        },

        type: {
            type: DataTypes.ENUM('favorites', 'custom'),
            allowNull: false,
            defaultValue: 'custom'
        },

        status: {
            type: DataTypes.ENUM('private', 'public'),
            allowNull: false,
            defaultValue: 'public'
        }

    },

    {
        sequelize, // necesario para conectarse a la bd
        modelName: 'Collection', // nombre del modelo
        tableName: 'Collection', // nombre de la tabla
        createdAt: true, // cada vez que crea un reporte coloca la fecha de creacion
        updatedAt: true,  // cada vez que se actualiza un reporte se coloca la fecha de actualizacion
        paranoid: true,
        underscored: true
    },

);

export default Collection;