const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use("/css", express.static(path.join(__dirname, "css")));
app.use("/img", express.static(path.join(__dirname, "img")));
app.use("/js", express.static(path.join(__dirname, "js")));
app.use(express.static(__dirname));

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

const conexion = mysql.createPool({
    host: process.env.MYSQLHOST,
    port: process.env.MYSQLPORT,
    database: process.env.MYSQLDATABASE,
    user: process.env.MYSQLUSER,
    password: process.env.MYSQLPASSWORD,
    waitForConnections: true,
    connectionLimit: 10
});

const crearTabla = `
    CREATE TABLE IF NOT EXISTS contactos (
        id INT AUTO_INCREMENT PRIMARY KEY,
        nombres VARCHAR(150) NOT NULL,
        direccion VARCHAR(200) NOT NULL,
        correo VARCHAR(150) NOT NULL,
        comentarios TEXT NOT NULL,
        fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
`;

conexion.query(crearTabla, (err) => {
    if (err) {
        console.error("Error conectando o creando tabla en Railway:", err.message);
    } else {
        console.log("Conectado a Railway y tabla contactos lista");
    }
});

app.get('/', function (req, res) {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/api/contactos', function (req, res) {
    const sql = "SELECT id, nombres, direccion, correo, comentarios FROM contactos ORDER BY id DESC";
    conexion.query(sql, function (error, results) {
        if (error) {
            console.error("Error al consultar contactos:", error.message);
            return res.status(500).json({ error: "Error al consultar la base de datos" });
        }
        res.json(results);
    });
});

app.post('/api/contactos', function (req, res) {
    const datos = req.body || {};
    const nombres = datos.nombres;
    const direccion = datos.direccion || datos.direction;
    const correo = datos.correo;
    const comentarios = datos.comentarios || datos.mensaje;

    if (!nombres || !direccion || !correo || !comentarios) {
        if (req.is('application/json')) {
            return res.status(400).json({ error: "Todos los campos son obligatorios" });
        }
        return res.send(`
            <script>
                alert("Completa todos los campos");
                window.history.back();
            </script>
        `);
    }

    const registrar = "INSERT INTO contactos (nombres, direccion, correo, comentarios) VALUES (?, ?, ?, ?)";
    conexion.query(registrar, [nombres, direccion, correo, comentarios], function (error) {
        if (error) {
            console.error("Error al insertar contacto:", error.message);
            if (req.is('application/json')) {
                return res.status(500).json({ error: "Error al guardar en Railway" });
            }
            return res.status(500).send(`
                <script>
                    alert("Error al guardar en la base de datos");
                    window.history.back();
                </script>
            `);
        }

        if (req.is('application/json')) {
            return res.status(201).json({ mensaje: "Datos almacenados correctamente" });
        }

        res.send(`
            <script>
                alert("Datos enviados correctamente");
                window.location.href="/contactos.html";
            </script>
        `);
    });
});

app.listen(PORT, () => {
    console.log("Servidor creado en puerto " + PORT);
});