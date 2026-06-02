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
        sequelize,
        modelName: 'CommentReport',
        tableName: 'comment_report',
        createdAt: true,
        updatedAt: true, 
        underscored: true
    },

);

export default CommentReport;