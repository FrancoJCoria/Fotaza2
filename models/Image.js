import { DataTypes, Model } from 'sequelize';
import sequelize from "../config/database.js";

class Image extends Model { }

Image.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
            allowNull: false
        },

    
        url: {
            type: DataTypes.STRING(255),
            allowNull: false,
            validate: {
                isUrl: true 
            }
        },

    
        public_id: {
            type: DataTypes.STRING(255),
            allowNull: false
        },

        
        licence: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false
        }
    },
    {
        sequelize,
        modelName: 'Image',
        tableName: 'image',
        createdAt: true,
        updatedAt: true,
        paranoid: true,
        underscored: true
    }
);

export default Image;