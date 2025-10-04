const express = require("express");
const multer = require("multer");
const path = require("path");
const mysql = require("mysql2");
const bodyParser = require("body-parser");
const session = require("express-session");


const app = express();
const PORT = 3000;

// Configurar MySQL
const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "2006", 
  database: "mi_panel"
});

db.connect(err => {
  if (err) throw err;
  console.log("Conectado a MySQL");
});

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(express.static("public"));
app.use("/uploads", express.static("uploads"));

// Configurar multer para subir imágenes
const storage = multer.diskStorage({
  destination: "./uploads/",
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

// ------------------- RUTAS -------------------

// Guardar producto
app.post("/agregar-producto", upload.single("imagen"), (req, res) => {
  const { titulo, descripcion } = req.body;
  const imagen = req.file ? "/uploads/" + req.file.filename : "";

  const sql = "INSERT INTO productos (imagen, titulo, descripcion) VALUES (?, ?, ?)";
  db.query(sql, [imagen, titulo, descripcion], err => {
    if (err) console.error(err);
    res.redirect("/admin.html");
  });
});

// Obtener producto o servicio qsy
app.get("/productos", (req, res) => {
  db.query("SELECT * FROM productos ORDER BY id DESC", (err, results) => {
    if (err) console.error(err);
    res.json(results);
  });
});

// Eliminar producto o servicio qsy
app.delete("/eliminar-producto/:id", (req, res) => {
  const id = req.params.id;
  db.query("DELETE FROM productos WHERE id = ?", [id], err => {
    if (err) {
      console.error(err);
      return res.status(500).send("Error eliminando producto");
    }
    res.sendStatus(200);
  });
});

// Editar productos o servicio qsy
app.put("/editar-producto/:id", upload.single("imagen"), (req, res) => {
  const id = req.params.id;
  const { titulo, descripcion } = req.body;
  const nuevaImagen = req.file ? "/uploads/" + req.file.filename : null;

  // actualiza la imagen 
  let sql, values;
  if (nuevaImagen) {
    sql = "UPDATE productos SET titulo = ?, descripcion = ?, imagen = ? WHERE id = ?";
    values = [titulo, descripcion, nuevaImagen, id];
  } else {
    sql = "UPDATE productos SET titulo = ?, descripcion = ? WHERE id = ?";
    values = [titulo, descripcion, id];
  }

  db.query(sql, values, err => {
    if (err) {
      console.error("Error al editar producto:", err);
      return res.status(500).send("Error editando producto");
    }
    res.sendStatus(200);
  });
});


// Guardar mensaje de contacto
app.post("/enviar-mensaje", (req, res) => {
  console.log("📨 Datos recibidos:", req.body); // <--- Agrega esto

  const { nombre, email, telefono, mensaje } = req.body;
  const sql = "INSERT INTO mensajes (nombre, email, telefono, mensaje) VALUES (?, ?, ?, ?)";
  db.query(sql, [nombre, email, telefono, mensaje], (err) => {
    if (err) {
      console.error("❌ Error guardando mensaje:", err);
      return res.status(500).send("Error guardando mensaje");
    }
    res.redirect("/contacto.html?enviado=1");
  });
});



// Obtener mensajes
app.get("/mensajes", (req, res) => {
  db.query("SELECT * FROM mensajes ORDER BY fecha DESC", (err, results) => {
    if (err) console.error(err);
    res.json(results);
  });
});


app.use(session({
  secret: "clave_secreta_segura",
  resave: false,
  saveUninitialized: true
}));

// ---------------- el login -----------------
app.post("/login", (req, res) => {
  const { usuario, password } = req.body;

  const sql = "SELECT * FROM usuarios WHERE usuario = ? AND password = ?";
  db.query(sql, [usuario, password], (err, results) => {
    if (err) {
      console.error(err);
      return res.send("Error en el servidor");
    }

    if (results.length > 0) {
      req.session.admin = true;
      res.redirect("/admin.html"); 
    } else {
      res.send("<h2>Usuario o contraseña incorrectos</h2><a href='/login.html'>Volver</a>");
    }
  });
});


app.get("/admin.html", (req, res) => {
  if (req.session.admin) {
    res.sendFile(path.join(__dirname, "public", "admin.html"));
  } else {
    res.redirect("/login.html");
  }
});



app.listen(PORT, () => console.log(`Servidor corriendo en http://localhost:${PORT}`));


