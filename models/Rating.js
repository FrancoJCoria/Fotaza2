import { DataTypes, Model } from 'sequelize';
import sequelize from "./config.js";

class Rating extends Model { }

Rating.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
            allowNull: false
        },

        // FK hacia la imagen valorada — declarado explícitamente para que
        // findOrCreate/save los incluya en el INSERT/UPDATE
        image_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: { model: 'image', key: 'id' }
        },

        // FK hacia el usuario que emite el voto
        user_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: { model: 'user', key: 'id' }
        },

        score: {
            type: DataTypes.INTEGER,
            allowNull: false,
            validate: { min: 1, max: 5 }
        }

    },

    {
        sequelize,
        modelName: 'Rating',
        tableName: 'rating',
        createdAt: true,
        updatedAt: false,
        underscored: true,
        indexes: [
            // Índice único: un usuario solo puede tener 1 fila por imagen
            { unique: true, fields: ['user_id', 'image_id'] }
        ]
    },

);

export default Rating;