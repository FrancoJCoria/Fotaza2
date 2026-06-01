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
        },

        hooks: {
            // Se ejecuta automáticamente antes de hacer un User.create()
            beforeCreate: async (user) => {
                if (user.password) {
                    const salt = await bcrypt.genSalt(10); // Genera la semilla de encriptación
                    user.password = await bcrypt.hash(user.password, salt); // Encripta
                }
            },

            beforeUpdate: async (user) => {
                // Solo re-encripta si la contraseña fue modificada
                if (user.changed('password')) {
                    const salt = await bcrypt.genSalt(10);
                    user.password = await bcrypt.hash(user.password, salt);
                }
            }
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