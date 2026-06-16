require("dotenv").config();
const express = require("express");
const { Pool } = require("pg");

const app = express();
/* istanbul ignore next */
const PORT = process.env.PORT || 3000;

const esTest = process.env.NODE_ENV === "test";
/* istanbul ignore next */
const nombreBD = esTest ? "tienda_crud_test" : (process.env.DB_NAME || "tienda_crud");

/* istanbul ignore next */
const configBase = {
    user: process.env.DB_USER || "postgres",
    host: process.env.DB_HOST || "localhost",
    password: process.env.DB_PASSWORD || "root",
    port: process.env.DB_PORT || 5432,
};

/* istanbul ignore next */
const pool = new Pool({ ...configBase, database: nombreBD });

/* istanbul ignore next */
const inicializar = async () => {
    if (esTest) {
        const poolAdmin = new Pool({ ...configBase, database: "postgres" });
        try {
            const res = await poolAdmin.query("SELECT 1 FROM pg_database WHERE datname = 'tienda_crud_test'");
            /* istanbul ignore next */
            if (res.rowCount === 0) {
                await poolAdmin.query("CREATE DATABASE tienda_crud_test");
                console.log("🛠️ BD 'tienda_crud_test' creada.");
            }
        } finally {
            await poolAdmin.end();
        }

        await pool.query(`
            CREATE TABLE IF NOT EXISTS categorias (
                id SERIAL PRIMARY KEY,
                nombre VARCHAR(100) NOT NULL
            )
        `);
        await pool.query(`
            CREATE TABLE IF NOT EXISTS productos (
                id SERIAL PRIMARY KEY,
                nombre VARCHAR(100) NOT NULL,
                precio NUMERIC(10,2) NOT NULL,
                categoria_id INTEGER REFERENCES categorias(id) ON DELETE CASCADE
            )
        `);
    } else {
        /* istanbul ignore next */
        try {
            const con = await pool.query("SELECT COUNT(*) FROM categorias");
            if (parseInt(con.rows[0].count) === 0) {
                await pool.query(`
                    INSERT INTO categorias (nombre) 
                    VALUES ('Electrónica'), ('Ropa'), ('Alimentos')
                `);
                console.log("📦 Categorías base inicializadas.");
            }
        } catch (error) {
            console.error("Error inicializando datos:", error.message);
        }
    }
};

const listo = inicializar();

app.use(express.json());
app.use(express.static(__dirname));

app.get("/api/categorias", async (req, res) => {
    try {
        const resultado = await pool.query("SELECT * FROM categorias ORDER BY nombre ASC");
        res.json(resultado.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get("/api/productos", async (req, res) => {
    try {
        const query = `
            SELECT p.id, p.nombre, p.precio, p.categoria_id, c.nombre AS categoria
            FROM productos p
            INNER JOIN categorias c ON p.categoria_id = c.id
            ORDER BY p.id DESC
        `;
        const resultado = await pool.query(query);
        res.json(resultado.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post("/api/productos", async (req, res) => {
    try {
        const { nombre, precio, categoria_id } = req.body;

        if (
            !nombre || nombre.trim() === "" ||
            isNaN(precio) || Number(precio) <= 0 ||
            !categoria_id || isNaN(categoria_id)
        ) {
            return res.status(400).json({ error: "Datos de producto inválidos o faltantes" });
        }

        const query = `
            INSERT INTO productos (nombre, precio, categoria_id)
            VALUES ($1, $2, $3)
            RETURNING id
        `;
        const resultado = await pool.query(query, [nombre.trim(), Number(precio), Number(categoria_id)]);
        res.json({ id: resultado.rows[0].id, mensaje: "Producto creado con éxito" });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.put("/api/productos/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const { nombre, precio, categoria_id } = req.body;

        await pool.query(
            "UPDATE productos SET nombre = $1, precio = $2, categoria_id = $3 WHERE id = $4",
            [nombre, Number(precio), Number(categoria_id), id]
        );
        res.json({ mensaje: "Producto actualizado con éxito" });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.delete("/api/productos/:id", async (req, res) => {
    try {
        const { id } = req.params;
        await pool.query("DELETE FROM productos WHERE id = $1", [id]);
        res.json({ mensaje: "Producto eliminado con éxito" });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

/* istanbul ignore next */
if (!esTest) {
    listo.then(() => {
        app.listen(PORT, () => {
            console.log(`✅ Servidor corriendo en http://localhost:${PORT}`);
        });
    });
}

module.exports = { app, pool, listo };