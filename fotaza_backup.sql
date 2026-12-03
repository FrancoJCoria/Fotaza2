-- Fotaza2 - Backup SQL (estructura + datos de prueba)
-- Generado para entrega TPI. Compatible con PostgreSQL.
-- Uso:
--   createdb fotaza
--   psql -d fotaza -f fotaza_backup.sql

BEGIN;

-- Limpiar si existe (para reimportar en DB vacía/limpia)
DROP TABLE IF EXISTS "collection_publication" CASCADE;
DROP TABLE IF EXISTS "publication_tag" CASCADE;
DROP TABLE IF EXISTS "user_follow" CASCADE;
DROP TABLE IF EXISTS "notification" CASCADE;
DROP TABLE IF EXISTS "message" CASCADE;
DROP TABLE IF EXISTS "comment_report" CASCADE;
DROP TABLE IF EXISTS "publication_report" CASCADE;
DROP TABLE IF EXISTS "rating" CASCADE;
DROP TABLE IF EXISTS "comment" CASCADE;
DROP TABLE IF EXISTS "image" CASCADE;
DROP TABLE IF EXISTS "collection" CASCADE;
DROP TABLE IF EXISTS "publication" CASCADE;
DROP TABLE IF EXISTS "tag" CASCADE;
DROP TABLE IF EXISTS "user" CASCADE;
DROP TABLE IF EXISTS "rol" CASCADE;

DROP TYPE IF EXISTS "enum_publication_status" CASCADE;
DROP TYPE IF EXISTS "enum_notification_type" CASCADE;
DROP TYPE IF EXISTS "enum_collection_status" CASCADE;
DROP TYPE IF EXISTS "enum_collection_type" CASCADE;
DROP TYPE IF EXISTS "enum_publication_report_status" CASCADE;
DROP TYPE IF EXISTS "enum_publication_report_reason" CASCADE;
DROP TYPE IF EXISTS "enum_comment_report_reason" CASCADE;

CREATE TYPE "enum_publication_status" AS ENUM ('active', 'paused', 'under_review', 'blocked');
CREATE TYPE "enum_notification_type" AS ENUM ('new_follower', 'new_comment', 'new_rating', 'image_interest');
CREATE TYPE "enum_collection_status" AS ENUM ('private', 'public');
CREATE TYPE "enum_collection_type" AS ENUM ('favorites', 'custom');
CREATE TYPE "enum_publication_report_status" AS ENUM ('pending', 'approved', 'dismissed');
CREATE TYPE "enum_publication_report_reason" AS ENUM ('copyright', 'inappropiate_content', 'spam', 'other');
CREATE TYPE "enum_comment_report_reason" AS ENUM ('spam', 'inappropiate_language', 'other');

CREATE TABLE "rol" (
  "id" SERIAL PRIMARY KEY,
  "nombre" VARCHAR(50) NOT NULL UNIQUE,
  "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE "user" (
  "id" SERIAL PRIMARY KEY,
  "name" VARCHAR(150),
  "username" VARCHAR(20) NOT NULL UNIQUE,
  "email" VARCHAR(150) NOT NULL UNIQUE,
  "password" VARCHAR(150) NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT TRUE,
  "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  "deleted_at" TIMESTAMP WITH TIME ZONE,
  "roleId" INTEGER REFERENCES "rol"("id") ON UPDATE CASCADE ON DELETE SET NULL
);

CREATE TABLE "tag" (
  "id" SERIAL PRIMARY KEY,
  "name" VARCHAR(50) NOT NULL UNIQUE,
  "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE "publication" (
  "id" SERIAL PRIMARY KEY,
  "title" VARCHAR(100) NOT NULL,
  "description" VARCHAR(255),
  "active_comments" BOOLEAN NOT NULL DEFAULT TRUE,
  "status" "enum_publication_status" NOT NULL DEFAULT 'active',
  "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  "deleted_at" TIMESTAMP WITH TIME ZONE,
  "user_id" INTEGER NOT NULL REFERENCES "user"("id") ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE TABLE "image" (
  "id" SERIAL PRIMARY KEY,
  "url" VARCHAR(255) NOT NULL,
  "public_id" VARCHAR(255) NOT NULL,
  "licence" BOOLEAN NOT NULL DEFAULT FALSE,
  "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  "deleted_at" TIMESTAMP WITH TIME ZONE,
  "publication_id" INTEGER NOT NULL REFERENCES "publication"("id") ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE TABLE "comment" (
  "id" SERIAL PRIMARY KEY,
  "content" VARCHAR(255) NOT NULL,
  "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  "user_id" INTEGER NOT NULL REFERENCES "user"("id") ON UPDATE CASCADE ON DELETE CASCADE,
  "publication_id" INTEGER NOT NULL REFERENCES "publication"("id") ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE TABLE "rating" (
  "id" SERIAL PRIMARY KEY,
  "score" INTEGER NOT NULL CHECK ("score" >= 1 AND "score" <= 5),
  "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  "user_id" INTEGER NOT NULL REFERENCES "user"("id") ON UPDATE CASCADE ON DELETE CASCADE,
  "image_id" INTEGER NOT NULL REFERENCES "image"("id") ON UPDATE CASCADE ON DELETE CASCADE,
  UNIQUE ("user_id", "image_id")
);

CREATE TABLE "publication_report" (
  "id" SERIAL PRIMARY KEY,
  "reason" "enum_publication_report_reason" NOT NULL,
  "description" TEXT NOT NULL,
  "status" "enum_publication_report_status" NOT NULL DEFAULT 'pending',
  "validator_id" INTEGER REFERENCES "user"("id") ON UPDATE CASCADE ON DELETE SET NULL,
  "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  "publication_id" INTEGER NOT NULL REFERENCES "publication"("id") ON UPDATE CASCADE ON DELETE CASCADE,
  "user_id" INTEGER NOT NULL REFERENCES "user"("id") ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE TABLE "comment_report" (
  "id" SERIAL PRIMARY KEY,
  "reason" "enum_comment_report_reason" NOT NULL,
  "description" TEXT NOT NULL,
  "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  "comment_id" INTEGER NOT NULL REFERENCES "comment"("id") ON UPDATE CASCADE ON DELETE CASCADE,
  "user_id" INTEGER NOT NULL REFERENCES "user"("id") ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE TABLE "notification" (
  "id" SERIAL PRIMARY KEY,
  "content" VARCHAR(255) NOT NULL,
  "type" "enum_notification_type" NOT NULL,
  "actor_id" INTEGER REFERENCES "user"("id") ON UPDATE CASCADE ON DELETE SET NULL,
  "reference_id" INTEGER,
  "status" BOOLEAN NOT NULL DEFAULT FALSE,
  "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  "user_id" INTEGER NOT NULL REFERENCES "user"("id") ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE TABLE "message" (
  "id" SERIAL PRIMARY KEY,
  "content" VARCHAR(255) NOT NULL,
  "status" BOOLEAN NOT NULL DEFAULT FALSE,
  "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  "sender_id" INTEGER NOT NULL REFERENCES "user"("id") ON UPDATE CASCADE ON DELETE CASCADE,
  "receiver_id" INTEGER NOT NULL REFERENCES "user"("id") ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE TABLE "collection" (
  "id" SERIAL PRIMARY KEY,
  "title" VARCHAR(100) NOT NULL,
  "type" "enum_collection_type" NOT NULL DEFAULT 'custom',
  "status" "enum_collection_status" NOT NULL DEFAULT 'private',
  "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  "user_id" INTEGER NOT NULL REFERENCES "user"("id") ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE TABLE "collection_publication" (
  "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  "collection_id" INTEGER NOT NULL REFERENCES "collection"("id") ON UPDATE CASCADE ON DELETE CASCADE,
  "publication_id" INTEGER NOT NULL REFERENCES "publication"("id") ON UPDATE CASCADE ON DELETE CASCADE,
  PRIMARY KEY ("collection_id", "publication_id")
);

CREATE TABLE "publication_tag" (
  "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  "publication_id" INTEGER NOT NULL REFERENCES "publication"("id") ON UPDATE CASCADE ON DELETE CASCADE,
  "tag_id" INTEGER NOT NULL REFERENCES "tag"("id") ON UPDATE CASCADE ON DELETE CASCADE,
  PRIMARY KEY ("publication_id", "tag_id")
);

CREATE TABLE "user_follow" (
  "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  "follower_id" INTEGER NOT NULL REFERENCES "user"("id") ON UPDATE CASCADE ON DELETE CASCADE,
  "following_id" INTEGER NOT NULL REFERENCES "user"("id") ON UPDATE CASCADE ON DELETE CASCADE,
  PRIMARY KEY ("follower_id", "following_id")
);

-- Datos de prueba
INSERT INTO "rol" ("id", "nombre") VALUES
  (1, 'validador'),
  (2, 'user');

INSERT INTO "user" ("id", "name", "username", "email", "password", "active", "roleId") VALUES
  (1, 'Administrador Fotaza', 'admin_fotaza', 'admin@fotaza.com', '$2b$10$wtQQztOfhIG3f416smeBtO5r5V30khBmGzcJyeIaZ6meWe.tIV0w6', TRUE, 1),
  (2, 'Sofía Ramírez', 'sofia_fotos', 'usuario1@fotaza.com', '$2b$10$qbJEPPd0oCuc1xhcxRBD.edgIZf.jhYaLdWKNK6Iy7JCpTrZJjZVS', TRUE, 2),
  (3, 'Martín González', 'martin_lens', 'usuario2@fotaza.com', '$2b$10$qbJEPPd0oCuc1xhcxRBD.edgIZf.jhYaLdWKNK6Iy7JCpTrZJjZVS', TRUE, 2),
  (4, 'Luna Herrera', 'luna_click', 'usuario3@fotaza.com', '$2b$10$qbJEPPd0oCuc1xhcxRBD.edgIZf.jhYaLdWKNK6Iy7JCpTrZJjZVS', TRUE, 2);

INSERT INTO "tag" ("id", "name") VALUES
  (1, 'Paisajes'), (2, 'Arquitectura'), (3, 'Naturaleza'), (4, 'Retratos'),
  (5, 'Nocturna'), (6, 'Urbano'), (7, 'Animales'), (8, 'Macro');

INSERT INTO "publication" ("id", "title", "description", "active_comments", "status", "user_id") VALUES
  (1, 'Atardecer en la montaña', 'Una vista increíble desde los Andes al caer el sol.', TRUE, 'active', 2),
  (2, 'Calles de Buenos Aires', 'El encanto arquitectónico del microcentro porteño.', TRUE, 'active', 2),
  (3, 'Bosque en otoño', 'Los colores del otoño en la Patagonia.', TRUE, 'active', 3),
  (4, 'Retrato urbano', 'Fotografía de calle en el barrio de San Telmo.', FALSE, 'active', 3),
  (5, 'Macro de flora', 'Detalles increíbles de una flor silvestre.', TRUE, 'active', 4),
  (6, 'Noche en la ciudad', 'Luces y sombras de la ciudad después de medianoche.', TRUE, 'active', 4),
  (7, 'Fauna silvestre', 'Aves del litoral argentino en su hábitat natural.', TRUE, 'under_review', 2);

INSERT INTO "image" ("id", "url", "public_id", "licence", "publication_id") VALUES
  (1, 'https://picsum.photos/seed/mountain1/800/600', 'seed/mountain1', FALSE, 1),
  (2, 'https://picsum.photos/seed/mountain2/800/600', 'seed/mountain2', TRUE, 1),
  (3, 'https://picsum.photos/seed/bsas1/800/600', 'seed/bsas1', FALSE, 2),
  (4, 'https://picsum.photos/seed/forest1/800/600', 'seed/forest1', FALSE, 3),
  (5, 'https://picsum.photos/seed/forest2/800/600', 'seed/forest2', FALSE, 3),
  (6, 'https://picsum.photos/seed/portrait1/800/600', 'seed/portrait1', TRUE, 4),
  (7, 'https://picsum.photos/seed/macro1/800/600', 'seed/macro1', FALSE, 5),
  (8, 'https://picsum.photos/seed/night1/800/600', 'seed/night1', FALSE, 6),
  (9, 'https://picsum.photos/seed/night2/800/600', 'seed/night2', TRUE, 6),
  (10, 'https://picsum.photos/seed/animals1/800/600', 'seed/animals1', FALSE, 7);

INSERT INTO "publication_tag" ("publication_id", "tag_id") VALUES
  (1,1),(1,3),(2,6),(2,2),(3,3),(3,1),(4,4),(4,6),(5,8),(5,3),(6,5),(6,6),(7,7),(7,3);

INSERT INTO "comment" ("id", "content", "user_id", "publication_id") VALUES
  (1, '¡Hermosa toma! Los colores son increíbles.', 3, 1),
  (2, 'Me encanta la composición de esta foto.', 4, 1),
  (3, 'Muy buen enfoque, ¿qué cámara usaste?', 2, 3),
  (4, 'El bokeh de esta foto es perfecto.', 4, 5),
  (5, 'Las luces nocturnas quedaron espectaculares.', 2, 6),
  (6, 'Buenos Aires siempre tan fotogénica.', 3, 2),
  (7, 'Qué paciencia tener para capturar esto.', 2, 5);

INSERT INTO "rating" ("id", "score", "user_id", "image_id") VALUES
  (1, 5, 3, 1),
  (2, 4, 4, 1),
  (3, 5, 2, 4),
  (4, 4, 4, 7);

INSERT INTO "user_follow" ("follower_id", "following_id") VALUES
  (3, 2), (4, 2), (2, 3);

INSERT INTO "collection" ("id", "title", "type", "status", "user_id") VALUES
  (1, 'Mis Favoritos', 'favorites', 'private', 2),
  (2, 'Mis Favoritos', 'favorites', 'private', 3),
  (3, 'Mis Favoritos', 'favorites', 'private', 4),
  (4, 'Inspiración urbana', 'custom', 'private', 2);

INSERT INTO "collection_publication" ("collection_id", "publication_id") VALUES
  (1, 3), (1, 6), (4, 2), (4, 6);

INSERT INTO "notification" ("id", "content", "type", "actor_id", "reference_id", "status", "user_id") VALUES
  (1, '@martin_lens comenzó a seguirte.', 'new_follower', 3, 3, FALSE, 2),
  (2, '@martin_lens comentó tu publicación.', 'new_comment', 3, 1, FALSE, 2),
  (3, '@luna_click valoró una de tus imágenes.', 'new_rating', 4, 1, TRUE, 2);

INSERT INTO "message" ("id", "content", "status", "sender_id", "receiver_id") VALUES
  (1, 'Hola Sofía, me interesa tu publicación "Atardecer en la montaña". ¿Podemos hablar sobre la imagen?', FALSE, 3, 2),
  (2, 'Hola Martín, sí. ¿Qué necesitás saber?', TRUE, 2, 3);

INSERT INTO "publication_report" ("id", "reason", "description", "status", "publication_id", "user_id") VALUES
  (1, 'copyright', 'Posible uso no autorizado de imagen.', 'pending', 7, 3),
  (2, 'other', 'Revisar procedencia de la foto.', 'pending', 7, 4);

-- Ajustar secuencias
SELECT setval(pg_get_serial_sequence('"rol"', 'id'), COALESCE(MAX(id), 1)) FROM "rol";
SELECT setval(pg_get_serial_sequence('"user"', 'id'), COALESCE(MAX(id), 1)) FROM "user";
SELECT setval(pg_get_serial_sequence('"tag"', 'id'), COALESCE(MAX(id), 1)) FROM "tag";
SELECT setval(pg_get_serial_sequence('"publication"', 'id'), COALESCE(MAX(id), 1)) FROM "publication";
SELECT setval(pg_get_serial_sequence('"image"', 'id'), COALESCE(MAX(id), 1)) FROM "image";
SELECT setval(pg_get_serial_sequence('"comment"', 'id'), COALESCE(MAX(id), 1)) FROM "comment";
SELECT setval(pg_get_serial_sequence('"rating"', 'id'), COALESCE(MAX(id), 1)) FROM "rating";
SELECT setval(pg_get_serial_sequence('"publication_report"', 'id'), COALESCE(MAX(id), 1)) FROM "publication_report";
SELECT setval(pg_get_serial_sequence('"comment_report"', 'id'), COALESCE(MAX(id), 1)) FROM "comment_report";
SELECT setval(pg_get_serial_sequence('"notification"', 'id'), COALESCE(MAX(id), 1)) FROM "notification";
SELECT setval(pg_get_serial_sequence('"message"', 'id'), COALESCE(MAX(id), 1)) FROM "message";
SELECT setval(pg_get_serial_sequence('"collection"', 'id'), COALESCE(MAX(id), 1)) FROM "collection";

COMMIT;
