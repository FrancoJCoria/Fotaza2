import { DataTypes, Model } from 'sequelize';
import sequelize from "./config.js";

class Role extends Model { }

Role.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true
        },

        nombre: {
            type: DataTypes.STRING(255),
            allowNull: false,
            unique: true
        }
    },

    {
        sequelize,
        modelName: 'Role',
        tableName: 'role',
        createdAt: true
    },

);

export default Role;