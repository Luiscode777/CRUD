-- ===========================================
-- SCRIPT: Crea las tablas de la base de datos
-- Motor: SQLite (no necesita servidor externo)
-- ===========================================

-- Tabla PADRE: una categoría puede tener muchos productos
CREATE TABLE IF NOT EXISTS categorias (
    id   INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL
);

-- Tabla HIJA: cada producto apunta a UNA categoría (llave foránea)
CREATE TABLE IF NOT EXISTS productos (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre       TEXT    NOT NULL,
    precio       REAL    NOT NULL,
    -- Esta columna es la "llave foránea" que crea la relación 1:N
    categoria_id INTEGER NOT NULL,
    FOREIGN KEY (categoria_id) REFERENCES categorias(id)
);

-- -----------------------------------------------
-- Datos de prueba para arrancar con algo visible
-- -----------------------------------------------
INSERT INTO categorias (nombre) VALUES ('Electrónica');
INSERT INTO categorias (nombre) VALUES ('Ropa');
INSERT INTO categorias (nombre) VALUES ('Alimentos');

INSERT INTO productos (nombre, precio, categoria_id) VALUES ('Audífonos',  89900, 1);
INSERT INTO productos (nombre, precio, categoria_id) VALUES ('Camiseta',   35000, 2);
INSERT INTO productos (nombre, precio, categoria_id) VALUES ('Chocolate',   5500, 3);
