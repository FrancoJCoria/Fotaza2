import { DataTypes, Model } from 'sequelize';
import sequelize from "../config/database.js";

class Tag extends Model { }

Tag.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
            allowNull: false
        },

        name: {
            type: DataTypes.STRING(50),
            allowNull: false,
            unique: true
        }


    },

    {
        sequelize, // necesario para conectarse a la bd
        modelName: 'Tag', // nombre del modelo
        tableName: 'tag', // nombre de la tabla
        createdAt: true, // cada vez que crea un reporte coloca la fecha de creacion
        updatedAt: false,  // cada vez que se actualiza un reporte se coloca la fecha de actualizacion
        underscored: true,
    },

);

export default Tag;