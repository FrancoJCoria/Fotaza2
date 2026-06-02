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
        sequelize, 
        modelName: 'Rating',
        tableName: 'rating', 
        createdAt: true, 
        updatedAt: false,
        underscored: true
    },

);

export default Rating;