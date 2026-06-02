import { DataTypes, Model } from 'sequelize';
import sequelize from "./config.js";
import bcrypt from 'bcrypt';

class User extends Model {

    async validatePassword(password) {
        return await bcrypt.compare(password, this.password);
    }
}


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



    },

    {
        sequelize, // necesario para conectarse a la bd
        modelName: 'User', // nombre del modelo
        tableName: 'user', // nombre de la tabla
        hooks: {
            // ESTO ES EL HOOK: Se ejecuta automáticamente antes de un INSERT o UPDATE en la BD
            beforeSave: async (user) => {
                // Si la contraseña fue modificada o es nueva, la encriptamos
                if (user.changed('password')) {
                    const salt = await bcrypt.genSalt(10);
                    user.password = await bcrypt.hash(user.password, salt); // Reemplaza el texto plano por el Hash
                }
            }
        },
        createdAt: true, // cada vez que crea un usuario coloca la fecha de creacion
        updatedAt: true,  // cada vez que se actualiza un usuario se coloca la fecha de actualizacion
        paranoid: true, // crea deleted_at y hace borrado logico
        underscored: true
    },

);

export default User;