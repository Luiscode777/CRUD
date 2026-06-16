process.env.NODE_ENV = "test";

const request = require("supertest");
const { app, pool, listo } = require("./server");

describe("Suite de Pruebas Unitarias Integrales — CRUD de Productos (PostgreSQL)", () => {

    let categoriasGuardadas = [];
    let productosGuardados = [];

    beforeAll(async () => {
        await listo;

        const cats = await pool.query("SELECT * FROM categorias");
        categoriasGuardadas = cats.rows;

        const prods = await pool.query("SELECT * FROM productos");
        productosGuardados = prods.rows;
    });

    afterAll(async () => {
        try {
            await pool.query("DELETE FROM productos");
            await pool.query("DELETE FROM categorias");

            for (const cat of categoriasGuardadas) {
                await pool.query(
                    "INSERT INTO categorias (id, nombre) VALUES ($1, $2)",
                    [cat.id, cat.nombre]
                );
            }

            for (const prod of productosGuardados) {
                await pool.query(
                    "INSERT INTO productos (id, nombre, precio, categoria_id) VALUES ($1, $2, $3, $4)",
                    [prod.id, prod.nombre, prod.precio, prod.categoria_id]
                );
            }

            await pool.query("SELECT setval('categorias_id_seq', (SELECT MAX(id) FROM categorias))");
            await pool.query("SELECT setval('productos_id_seq', (SELECT MAX(id) FROM productos))");

        } catch (err) {
            console.error("Error restaurando la BD:", err.message);
        } finally {
            await pool.end();
        }
    });

    beforeEach(async () => {
        await pool.query("DELETE FROM productos");
        await pool.query("DELETE FROM categorias");
    });

    /* ==================================
    1. LISTAR VACÍO
    ================================== */
    test("GET /api/productos - lista vacía al inicio", async () => {
        const res = await request(app).get("/api/productos").expect(200);
        expect(res.body).toEqual([]);
    });

    /* ==================================
    2. CREAR PRODUCTO VÁLIDO
    ================================== */
    test("POST /api/productos - crear producto válido", async () => {
        const catRes = await pool.query("INSERT INTO categorias (nombre) VALUES ('Electrónica') RETURNING id");
        const categoriaId = catRes.rows[0].id;

        const res = await request(app)
            .post("/api/productos")
            .send({ nombre: "Laptop", precio: 2000, categoria_id: categoriaId })
            .expect(200);

        expect(res.body).toHaveProperty("id");
    });

    /* ==================================
       3. ERROR NOMBRE VACÍO
    ================================== */
    test("POST /api/productos - nombre vacío falla", async () => {
        await request(app)
            .post("/api/productos")
            .send({ nombre: "", precio: 100, categoria_id: 1 })
            .expect(400);
    });

    /* ==================================
       4. ERROR SIN CATEGORÍA
    ================================== */
    test("POST /api/productos - sin categoría falla", async () => {
        await request(app)
            .post("/api/productos")
            .send({ nombre: "Mesa", precio: 100 })
            .expect(400);
    });

    /* ==================================
       5. GET PRODUCTOS CON DATOS
    ================================== */
    test("GET /api/productos - con datos", async () => {
        const catRes = await pool.query("INSERT INTO categorias (nombre) VALUES ('Electrónica') RETURNING id");
        const categoriaId = catRes.rows[0].id;

        await pool.query(
            "INSERT INTO productos (nombre, precio, categoria_id) VALUES ($1, $2, $3)",
            ["Mouse", 50, categoriaId]
        );

        const res = await request(app).get("/api/productos").expect(200);
        expect(res.body.length).toBe(1);
        expect(res.body[0].nombre).toBe("Mouse");
    });

    /* ==================================
       6. UPDATE PRODUCTO
    ================================== */
    test("PUT /api/productos/:id - actualizar", async () => {
        const catRes = await pool.query("INSERT INTO categorias (nombre) VALUES ('Electrónica') RETURNING id");
        const categoriaId = catRes.rows[0].id;

        const prodRes = await pool.query(
            "INSERT INTO productos (nombre, precio, categoria_id) VALUES ($1, $2, $3) RETURNING id",
            ["Teclado", 100, categoriaId]
        );

        await request(app)
            .put(`/api/productos/${prodRes.rows[0].id}`)
            .send({ nombre: "Teclado RGB", precio: 150, categoria_id: categoriaId })
            .expect(200);
    });

    /* ==================================
       7. DELETE PRODUCTO
    ================================== */
    test("DELETE /api/productos/:id", async () => {
        const catRes = await pool.query("INSERT INTO categorias (nombre) VALUES ('Hogar') RETURNING id");
        const categoriaId = catRes.rows[0].id;

        const prodRes = await pool.query(
            "INSERT INTO productos (nombre, precio, categoria_id) VALUES ($1, $2, $3) RETURNING id",
            ["Silla", 80, categoriaId]
        );

        await request(app).delete(`/api/productos/${prodRes.rows[0].id}`).expect(200);
    });

    /* ==================================
       8. GET CATEGORÍAS
    ================================== */
    test("GET /api/categorias", async () => {
        await pool.query("INSERT INTO categorias (nombre) VALUES ('Alimentos')");

        const res = await request(app).get("/api/categorias").expect(200);
        expect(Array.isArray(res.body)).toBe(true);
        expect(res.body.length).toBe(1);
    });

    /* ==================================
       9. ERROR 500 LISTADO
    ================================== */
    test("GET /api/productos - error 500", async () => {
        const spy = jest.spyOn(pool, "query").mockRejectedValueOnce(new Error("DB error"));
        await request(app).get("/api/productos").expect(500);
        spy.mockRestore();
    });

    /* ==================================
       10. ERROR 500 CREATE
    ================================== */
    test("POST /api/productos - error 500", async () => {
        const spy = jest.spyOn(pool, "query").mockRejectedValueOnce(new Error("DB error"));
        await request(app)
            .post("/api/productos")
            .send({ nombre: "Test", precio: 10, categoria_id: 1 })
            .expect(500);
        spy.mockRestore();
    });

    /* ==================================
       11. ERROR 500 UPDATE
    ================================== */
    test("PUT /api/productos/:id - error 500", async () => {
        const spy = jest.spyOn(pool, "query").mockRejectedValueOnce(new Error("DB error"));
        await request(app)
            .put("/api/productos/1")
            .send({ nombre: "Test Update", precio: 20, categoria_id: 1 })
            .expect(500);
        spy.mockRestore();
    });

    /* ==================================
       12. ERROR 500 DELETE
    ================================== */
    test("DELETE /api/productos/:id - error 500", async () => {
        const spy = jest.spyOn(pool, "query").mockRejectedValueOnce(new Error("DB error"));
        await request(app).delete("/api/productos/1").expect(500);
        spy.mockRestore();
    });

    /* ==================================
       13. ERROR 500 CATEGORÍAS
    ================================== */
    test("GET /api/categorias - error 500", async () => {
        const spy = jest.spyOn(pool, "query").mockRejectedValueOnce(new Error("DB error"));
        await request(app).get("/api/categorias").expect(500);
        spy.mockRestore();
    });

});