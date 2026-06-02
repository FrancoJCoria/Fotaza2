import { DataTypes, Model } from 'sequelize';
import sequelize from "../config/database.js";

class Comment extends Model { }

Comment.init(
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
        }
    },

    {
        sequelize,
        modelName: 'Comment',
        tableName: 'comment',
        createdAt: true, 
        updatedAt: true,  
        paranoid: true,
        underscored: true
    },

);

export default Comment;