import { DataTypes, Model } from 'sequelize';
import sequelize from "../config/database.js";

class PublicationReport extends Model { }

PublicationReport.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
            allowNull: false
        },

        reason: {
            type: DataTypes.ENUM('copyright', 'inappropiate_content', 'spam', 'other'),
            allowNull: false
        },

        description: {
            type: DataTypes.STRING(255),
            allowNull: false
        },

        status: {
            type: DataTypes.ENUM('pending', 'approved', 'dismissed'),
            allowNull: false,
            defaultValue: 'pending'
        }

    },

    {
        sequelize, // necesario para conectarse a la bd
        modelName: 'PublicationReport', // nombre del modelo
        tableName: 'publication_report', // nombre de la tabla
        createdAt: true, // cada vez que crea un reporte coloca la fecha de creacion
        updatedAt: true,  // cada vez que se actualiza un reporte se coloca la fecha de actualizacion
        underscored: true
    },

);

export default PublicationReport;