import { DataTypes, Model } from 'sequelize';
import sequelize from "../config/database.js";

class Rating extends Model { }

Rating.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
            allowNull: false
        },

        score: {
            type: DataTypes.INTEGER,
            allowNull: false
        }

    },

    {
        sequelize, // necesario para conectarse a la bd
        modelName: 'Rating', // nombre del modelo
        tableName: 'rating', // nombre de la tabla
        createdAt: true, // cada vez que crea un usuario coloca la fecha de creacion
        updatedAt: false,  // cada vez que se actualiza un usuario se coloca la fecha de actualizacion
        underscored: true
    },

);

export default Rating;