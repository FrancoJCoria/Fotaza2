import { DataTypes, Model } from 'sequelize';
import sequelize from "../config/database.js";

class User extends Model { }

User.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
            allowNull: false
        },

        username: {
            type: DataTypes.STRING(30),
            allowNull: false,
            unique: true
        },

        name: {
            type: DataTypes.STRING(100),
            allowNull: false
        },

        password: {
            type: DataTypes.STRING,
            allowNull: false,
        },

        email: {
            type: DataTypes.STRING,
            allowNull: false,
            unique: true
        },

        rol: {
            type: DataTypes.ENUM('user', 'validador', 'admin'),
            allowNull: false,
            defaultValue: 'user'
        },

        active: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true
        }

    },

    {
        sequelize, // necesario para conectarse a la bd
        modelName: 'User', // nombre del modelo
        tableName: 'user', // nombre de la tabla
        createdAt: true, // cada vez que crea un usuario coloca la fecha de creacion
        updatedAt: true,  // cada vez que se actualiza un usuario se coloca la fecha de actualizacion
        paranoid: true, // crea deleted_at y hace borrado logico
        underscored: true,
    },

);

export default User;