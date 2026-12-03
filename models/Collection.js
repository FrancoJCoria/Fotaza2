import { DataTypes, Model } from 'sequelize';
import sequelize from "./config.js";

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
            type: DataTypes.STRING(100),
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
            defaultValue: 'private'
        }

    },

    {
        sequelize, 
        modelName: 'Collection', 
        tableName: 'collection', 
        createdAt: true, 
        updatedAt: true,  
        paranoid: true,
        underscored: true
    },

);

export default Collection;