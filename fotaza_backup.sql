-- Fotaza2 - Backup SQL (estructura + datos de prueba TPI)
-- Generado para entrega TPI. Compatible con PostgreSQL.
-- Uso:
--   createdb fotaza
--   psql -d fotaza -f fotaza_backup.sql
--
-- Incluye datos para demostrar TODOS los flujos:
-- roles, login, publicaciones multi-imagen, tags, licencia/marca de agua,
-- comentarios y cierre de comentarios, denuncia de comentarios, ratings por imagen,
-- denuncias de publicación (under_review y bloqueadas), favoritos/colecciones privadas,
-- follows, notificaciones de los 4 tipos y mensajería privada.

BEGIN;

-- Limpiar para reimportar
DROP TABLE IF EXISTS "collection_publication" CASCADE;
DROP TABLE IF EXISTS "publication_tag" CASCADE;
DROP TABLE IF EXISTS "user_follower" CASCADE;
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
  "name" VARCHAR(100) NOT NULL,
  "username" VARCHAR(30) NOT NULL UNIQUE,
  "email" VARCHAR(255) NOT NULL UNIQUE,
  "password" VARCHAR(255) NOT NULL,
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
  "user_id" INTEGER NOT NULL REFERENCES "user"("id") ON UPDATE CASCADE ON DELETE CASCADE,
  "image_id" INTEGER NOT NULL REFERENCES "image"("id") ON UPDATE CASCADE ON DELETE CASCADE,
  UNIQUE ("user_id", "image_id")
);

CREATE TABLE "publication_report" (
  "id" SERIAL PRIMARY KEY,
  "reason" "enum_publication_report_reason" NOT NULL,
  "description" VARCHAR(255) NOT NULL,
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
  "description" VARCHAR(255) NOT NULL,
  "status" "enum_publication_report_status" NOT NULL DEFAULT 'pending',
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
  "deleted_at" TIMESTAMP WITH TIME ZONE,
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
  "deleted_at" TIMESTAMP WITH TIME ZONE,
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

CREATE TABLE "user_follower" (
  "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  "follower_id" INTEGER NOT NULL REFERENCES "user"("id") ON UPDATE CASCADE ON DELETE CASCADE,
  "following_id" INTEGER NOT NULL REFERENCES "user"("id") ON UPDATE CASCADE ON DELETE CASCADE,
  PRIMARY KEY ("follower_id", "following_id")
);

-- Roles
INSERT INTO "rol" ("id", "nombre") VALUES (1, 'validador'), (2, 'user');

-- Usuarios (passwords hasheados con bcrypt; ver README)
INSERT INTO "user" ("id", "name", "username", "email", "password", "active", "roleId") VALUES
  (1, 'Administrador Fotaza', 'admin_fotaza', 'admin@fotaza.com', '$2b$10$6EVTuYYlaftUaR9K8qrUKOcuDGXyyET6iwcF6GqwWfQQFUeGzH7fC', TRUE, 1),
  (2, 'Sofía Ramírez', 'sofia_fotos', 'usuario1@fotaza.com', '$2b$10$nP4xzKAjdRQvn5uGkpQI3.fP/hhx0nQQiVKAxkpIt5ftEENXp02q.', TRUE, 2),
  (3, 'Martín González', 'martin_lens', 'usuario2@fotaza.com', '$2b$10$nP4xzKAjdRQvn5uGkpQI3.fP/hhx0nQQiVKAxkpIt5ftEENXp02q.', TRUE, 2),
  (4, 'Luna Herrera', 'luna_click', 'usuario3@fotaza.com', '$2b$10$nP4xzKAjdRQvn5uGkpQI3.fP/hhx0nQQiVKAxkpIt5ftEENXp02q.', TRUE, 2),
  (5, 'Camila Torres', 'camila_lente', 'camila@fotaza.com', '$2b$10$RxnnadYVG.A/UTLn9I1LyetuMwoKxmONYtk3DXJW1jur4mMtZ3a..', TRUE, 2),
  (6, 'Nicolás Díaz', 'nico_noche', 'nico@fotaza.com', '$2b$10$60fnrjcUf/qE5QMK8k.greYAXlyHMEFrrrzEK2mAGO53rOqQ9dUUq', TRUE, 2),
  (7, 'Usuario Inactivo Demo', 'usuario_inactivo', 'inactivo@fotaza.com', '$2b$10$mamrrvHNRWw2b5tjZ9f0EOtwtfSKVAGs4PlJAvpVs7/vU5yS54X8S', FALSE, 2);

-- Tags (incluye extras para búsqueda combinable)
INSERT INTO "tag" ("id", "name") VALUES
  (1, 'Paisajes'), (2, 'Arquitectura'), (3, 'Naturaleza'), (4, 'Retratos'),
  (5, 'Nocturna'), (6, 'Urbano'), (7, 'Animales'), (8, 'Macro'),
  (9, 'Viajes'), (10, 'Bodegones');

-- Publicaciones (active, under_review, blocked, comments cerrados)
INSERT INTO "publication" ("id", "title", "description", "active_comments", "status", "user_id") VALUES
  (1, 'Atardecer en la montaña', 'Una vista increíble desde los Andes al caer el sol.', TRUE, 'active', 2),
  (2, 'Calles de Buenos Aires', 'El encanto arquitectónico del microcentro porteño.', TRUE, 'active', 2),
  (3, 'Bosque en otoño', 'Los colores del otoño en la Patagonia.', TRUE, 'active', 3),
  (4, 'Retrato urbano', 'Fotografía de calle en el barrio de San Telmo.', FALSE, 'active', 3),
  (5, 'Macro de flora', 'Detalles increíbles de una flor silvestre.', TRUE, 'active', 4),
  (6, 'Noche en la ciudad', 'Luces y sombras de la ciudad después de medianoche.', TRUE, 'active', 6),
  (7, 'Fauna silvestre', 'Aves del litoral argentino en su hábitat natural.', TRUE, 'under_review', 2),
  (8, 'Paisaje con marca de agua', 'Ejemplo de imagen protegida con licencia y marca de agua.', TRUE, 'active', 5),
  (9, 'Arquitectura moderna', 'Edificio contemporáneo con líneas limpias.', TRUE, 'active', 5),
  (10, 'Publicación bloqueada por denuncias', 'Esta publicación fue dada de baja por el validador.', TRUE, 'blocked', 7),
  (11, 'Publicación bloqueada 2', 'Segunda publicación dada de baja del usuario inactivo.', TRUE, 'blocked', 7),
  (12, 'Publicación bloqueada 3', 'Tercera publicación dada de baja: el autor queda inactivo.', TRUE, 'blocked', 7);

-- Imágenes (licence=TRUE simula licencia/marca de agua)
INSERT INTO "image" ("id", "url", "public_id", "licence", "publication_id") VALUES
  (1, 'https://picsum.photos/seed/mountain1/800/600', 'seed/mountain1', TRUE, 1),
  (2, 'https://picsum.photos/seed/mountain2/800/600', 'seed/mountain2', FALSE, 1),
  (3, 'https://picsum.photos/seed/bsas1/800/600', 'seed/bsas1', FALSE, 2),
  (4, 'https://picsum.photos/seed/bsas2/800/600', 'seed/bsas2', TRUE, 2),
  (5, 'https://picsum.photos/seed/forest1/800/600', 'seed/forest1', FALSE, 3),
  (6, 'https://picsum.photos/seed/portrait1/800/600', 'seed/portrait1', TRUE, 4),
  (7, 'https://picsum.photos/seed/macro1/800/600', 'seed/macro1', FALSE, 5),
  (8, 'https://picsum.photos/seed/night1/800/600', 'seed/night1', TRUE, 6),
  (9, 'https://picsum.photos/seed/night2/800/600', 'seed/night2', FALSE, 6),
  (10, 'https://picsum.photos/seed/animals1/800/600', 'seed/animals1', FALSE, 7),
  (11, 'https://picsum.photos/seed/watermark1/800/600', 'seed/watermark1', TRUE, 8),
  (12, 'https://picsum.photos/seed/arch1/800/600', 'seed/arch1', FALSE, 9),
  (13, 'https://picsum.photos/seed/blocked1/800/600', 'seed/blocked1', FALSE, 10),
  (14, 'https://picsum.photos/seed/blocked2/800/600', 'seed/blocked2', FALSE, 11),
  (15, 'https://picsum.photos/seed/blocked3/800/600', 'seed/blocked3', FALSE, 12);

INSERT INTO "publication_tag" ("publication_id", "tag_id") VALUES
  (1,1),(1,3),(1,9),
  (2,6),(2,2),(2,9),
  (3,3),(3,1),
  (4,4),(4,6),
  (5,8),(5,3),(5,10),
  (6,5),(6,6),
  (7,7),(7,3),
  (8,1),(8,9),
  (9,2),(9,6);

INSERT INTO "comment" ("id", "content", "user_id", "publication_id") VALUES
  (1, '¡Hermosa toma! Los colores son increíbles.', 3, 1),
  (2, 'Me encanta la composición de esta foto.', 4, 1),
  (3, 'Muy buen enfoque, ¿qué cámara usaste?', 2, 3),
  (4, 'El bokeh de esta foto es perfecto.', 4, 5),
  (5, 'Las luces nocturnas quedaron espectaculares.', 2, 6),
  (6, 'Buenos Aires siempre tan fotogénica.', 3, 2),
  (7, 'Qué paciencia tener para capturar esto.', 2, 5),
  (8, 'Comentario denunciado por spam.', 6, 8);

INSERT INTO "rating" ("id", "score", "user_id", "image_id") VALUES
  (1, 5, 3, 1),
  (2, 4, 4, 1),
  (3, 5, 5, 2),
  (4, 5, 4, 5),
  (5, 3, 5, 5),
  (6, 4, 4, 8),
  (7, 5, 3, 8),
  (8, 4, 3, 7),
  (9, 5, 3, 11);

-- Denuncias de publicación: 4 pendientes en "Fauna silvestre" (under_review) y 1 en "Arquitectura moderna"
INSERT INTO "publication_report" ("id", "reason", "description", "status", "publication_id", "user_id") VALUES
  (1, 'copyright', 'Posible imagen con copyright ajeno.', 'pending', 7, 3),
  (2, 'other', 'Solicitud de revisión de procedencia.', 'pending', 7, 4),
  (3, 'spam', 'Contenido repetido en otras publicaciones.', 'pending', 7, 5),
  (4, 'inappropiate_content', 'Revisar contenido de la publicación.', 'pending', 7, 6),
  (5, 'other', 'Reporte individual para probar flujo.', 'pending', 9, 4);

-- Denuncias de comentarios (el autor de la publicación 8 puede ver/borrar)
INSERT INTO "comment_report" ("id", "reason", "description", "status", "comment_id", "user_id") VALUES
  (1, 'spam', 'Comentario de spam en la publicación.', 'pending', 8, 5),
  (2, 'inappropiate_language', 'Lenguaje inapropiado.', 'pending', 8, 2);

-- Seguimientos (Sofía sigue a Martín y Nicolás; otros siguen a Sofía)
INSERT INTO "user_follower" ("follower_id", "following_id") VALUES
  (2, 3), (2, 6), (3, 2), (4, 2), (5, 2), (5, 6);

-- Favoritos y colección privada
INSERT INTO "collection" ("id", "title", "type", "status", "user_id") VALUES
  (1, 'Mis Favoritos', 'favorites', 'private', 2),
  (2, 'Mis Favoritos', 'favorites', 'private', 3),
  (3, 'Mis Favoritos', 'favorites', 'private', 4),
  (4, 'Mis Favoritos', 'favorites', 'private', 5),
  (5, 'Inspiración urbana', 'custom', 'private', 2);

INSERT INTO "collection_publication" ("collection_id", "publication_id") VALUES
  (1, 6), (1, 3), (2, 6), (3, 6), (4, 6), (5, 2), (5, 6);

-- Notificaciones de los 4 tipos + follows
INSERT INTO "notification" ("id", "content", "type", "actor_id", "reference_id", "status", "user_id") VALUES
  (1, '@martin_lens comenzó a seguirte.', 'new_follower', 3, 3, FALSE, 2),
  (2, '@martin_lens comentó tu publicación.', 'new_comment', 3, 1, FALSE, 2),
  (3, '@luna_click valoró una de tus imágenes.', 'new_rating', 4, 1, TRUE, 2),
  (4, '@nico_noche está interesado en adquirir una de tus imágenes.', 'image_interest', 6, 1, FALSE, 2),
  (5, '@sofia_fotos comenzó a seguirte.', 'new_follower', 2, 2, FALSE, 3);

-- Mensajería privada (flujo "me interesa")
INSERT INTO "message" ("id", "content", "status", "sender_id", "receiver_id") VALUES
  (1, 'Hola Sofía, me interesa "Atardecer en la montaña". ¿Podemos hablar sobre la imagen?', FALSE, 6, 2),
  (2, 'Hola Nicolás, sí. ¿Qué necesitás saber?', TRUE, 2, 6),
  (3, '¿La imagen con licencia incluye archivo sin marca de agua?', FALSE, 6, 2),
  (4, 'Hola Camila, me interesa tu publicación "Arquitectura moderna".', FALSE, 3, 5);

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
