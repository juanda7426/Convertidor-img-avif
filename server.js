const express = require('express');
const multer = require('multer');
const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

const app = express();
const upload = multer({ storage: multer.memoryStorage() });

// Crear carpeta de salida si no existe
const outputDir = path.join(__dirname, 'convertidas');
if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir);

// HTML simple embebido para no complicarnos con archivos extra
app.get('/', (req, res) => {
    res.send(`
        <h1>Convertidor a AVIF - DomoClean Tools</h1>
        <form action="/convertir" method="post" enctype="multipart/form-data">
            <input type="file" name="imagen" accept="image/*" required>
            <button type="submit">Convertir a AVIF</button>
        </form>
        <p>Las imágenes aparecerán en la carpeta <strong>/convertidas</strong></p>
    `);
});

app.post('/convertir', upload.single('imagen'), async (req, res) => {
    if (!req.file) return res.status(400).send('No subiste ninguna imagen.');

    const nombreSinExt = path.parse(req.file.originalname).name;
    const nombreSalida = `${nombreSinExt}-${Date.now()}.avif`;
    const rutaSalida = path.join(outputDir, nombreSalida);

    try {
        await sharp(req.file.buffer)
            .avif({ quality: 65, effort: 4 }) // Calidad 65 es excelente para web
            .toFile(rutaSalida);

        res.send(`
            <h2>✅ ¡Conversión exitosa!</h2>
            <p>Archivo guardado como: <strong>${nombreSalida}</strong></p>
            <a href="/">Convertir otra</a>
        `);
    } catch (error) {
        res.status(500).send('Error en la conversión: ' + error.message);
    }
});

app.listen(3000, () => console.log('🚀 App corriendo en http://localhost:3000'));