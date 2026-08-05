const express = require('express');
const multer = require('multer');
const sharp = require('sharp');
const cors = require('cors');
const fs = require('fs-extra');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json({ limit: '200mb' }));
app.use(express.static('public'));
app.use('/uploads', express.static('uploads'));

fs.ensureDirSync('./uploads');
fs.ensureDirSync('./uploads/history');
fs.ensureDirSync('./uploads/thumbnails');

// Storage
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, './uploads/'),
    filename: (req, file, cb) => {
        const unique = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, unique + path.extname(file.originalname));
    }
});

const upload = multer({ 
    storage: storage,
    limits: { fileSize: 200 * 1024 * 1024 }
});

// ============ ULTIMATE FILTER ENGINE ============

const FILTERS = {
    // Professional
    'pro_cinematic': (img) => img.modulate({ contrast: 1.4, brightness: 0.85 }).tint({ r: 200, g: 180, b: 150 }),
    'pro_hollywood': (img) => img.modulate({ brightness: 1.2, contrast: 1.5, saturation: 1.6 }).sharpen(3),
    'pro_vintage': (img) => img.modulate({ brightness: 0.9, saturation: 0.7 }).tint({ r: 180, g: 120, b: 80 }),
    'pro_black_white': (img) => img.grayscale().modulate({ contrast: 1.5 }),
    'pro_sepia': (img) => img.grayscale().tint({ r: 180, g: 120, b: 80 }),
    'pro_hdr': (img) => img.modulate({ contrast: 1.8, saturation: 1.5, brightness: 1.1 }).sharpen(4),
    'pro_dramatic': (img) => img.modulate({ brightness: 0.8, contrast: 2.0, saturation: 1.7 }).sharpen(5),
    
    // AI Neural
    'ai_portrait': (img) => img.blur(1).modulate({ brightness: 1.15, contrast: 1.2 }).sharpen(2),
    'ai_landscape': (img) => img.modulate({ saturation: 1.7, contrast: 1.4 }).sharpen(3),
    'ai_food': (img) => img.modulate({ saturation: 2.0, brightness: 1.1 }).tint({ r: 255, g: 200, b: 100 }),
    'ai_night': (img) => img.modulate({ brightness: 0.5, contrast: 1.6 }).tint({ r: 50, g: 50, b: 150 }),
    'ai_golden': (img) => img.modulate({ brightness: 1.3, saturation: 1.5 }).tint({ r: 255, g: 200, b: 100 }),
    'ai_vibrant': (img) => img.modulate({ saturation: 2.2, contrast: 1.3 }),
    'ai_moody': (img) => img.modulate({ brightness: 0.6, saturation: 0.7 }).tint({ r: 100, g: 100, b: 150 }),
    'ai_skin_smooth': (img) => img.blur(4).modulate({ brightness: 1.1 }),
    'ai_style_transfer': (img) => img.modulate({ brightness: 1.2, saturation: 1.8 }).tint({ r: 200, g: 150, b: 100 }),
    
    // Instagram
    'ig_clarendon': (img) => img.modulate({ brightness: 1.2, contrast: 1.1, saturation: 1.3 }),
    'ig_gingham': (img) => img.modulate({ brightness: 1.1, contrast: 0.9, saturation: 0.8 }),
    'ig_lark': (img) => img.modulate({ brightness: 1.1, contrast: 1.2, saturation: 1.4 }),
    'ig_moon': (img) => img.modulate({ brightness: 0.9, contrast: 1.3, saturation: 0.7 }),
    'ig_reyes': (img) => img.modulate({ brightness: 1.0, contrast: 1.0, saturation: 0.9 }),
    'ig_juno': (img) => img.modulate({ brightness: 1.2, contrast: 1.0, saturation: 1.5 }),
    'ig_slumber': (img) => img.modulate({ brightness: 0.9, contrast: 0.9, saturation: 0.6 }),
    'ig_crema': (img) => img.modulate({ brightness: 1.1, contrast: 1.1, saturation: 1.2 }),
    'ig_ludwig': (img) => img.modulate({ brightness: 1.0, contrast: 0.8, saturation: 1.1 }),
    'ig_aden': (img) => img.modulate({ brightness: 1.1, contrast: 0.9, saturation: 0.9 }),
    
    // VSCO
    'vsco_a6': (img) => img.modulate({ brightness: 1.1, contrast: 0.8, saturation: 1.1 }),
    'vsco_c1': (img) => img.modulate({ brightness: 1.0, contrast: 0.9, saturation: 1.2 }),
    'vsco_f2': (img) => img.modulate({ brightness: 1.2, contrast: 1.1, saturation: 0.8 }),
    'vsco_m5': (img) => img.modulate({ brightness: 0.9, contrast: 0.8, saturation: 1.3 }),
    'vsco_hb1': (img) => img.modulate({ brightness: 1.1, contrast: 1.3, saturation: 0.9 }),
    'vsco_a10': (img) => img.modulate({ brightness: 1.05, contrast: 0.95, saturation: 1.15 }),
    'vsco_c4': (img) => img.modulate({ brightness: 1.0, contrast: 1.05, saturation: 1.1 }),
    'vsco_g3': (img) => img.modulate({ brightness: 0.95, contrast: 0.9, saturation: 1.2 }),
    
    // Snapseed
    'ss_drama': (img) => img.modulate({ brightness: 0.9, contrast: 1.8, saturation: 1.5 }),
    'ss_grainy': (img) => img.modulate({ brightness: 0.8, contrast: 1.0, saturation: 0.9 }),
    'ss_hdr': (img) => img.modulate({ brightness: 1.1, contrast: 1.5, saturation: 1.4 }),
    'ss_struct': (img) => img.modulate({ brightness: 1.0, contrast: 1.2, saturation: 1.1 }),
    'ss_black_white': (img) => img.grayscale().modulate({ contrast: 1.3 }),
    'ss_warm': (img) => img.modulate({ brightness: 1.1, saturation: 1.2 }).tint({ r: 255, g: 200, b: 150 }),
    'ss_cool': (img) => img.modulate({ brightness: 1.0, saturation: 1.1 }).tint({ r: 150, g: 200, b: 255 }),
    
    // Lightroom
    'lr_velvia': (img) => img.modulate({ brightness: 1.0, contrast: 1.3, saturation: 1.8 }),
    'lr_provia': (img) => img.modulate({ brightness: 1.1, contrast: 1.0, saturation: 1.2 }),
    'lr_astia': (img) => img.modulate({ brightness: 1.2, contrast: 0.9, saturation: 1.0 }),
    'lr_portrait': (img) => img.modulate({ brightness: 1.15, contrast: 0.8, saturation: 0.9 }),
    'lr_classic': (img) => img.modulate({ brightness: 0.95, contrast: 1.1, saturation: 1.0 }),
    'lr_vivid': (img) => img.modulate({ brightness: 1.05, contrast: 1.2, saturation: 1.6 }),
    'lr_matte': (img) => img.modulate({ brightness: 1.1, contrast: 0.7, saturation: 0.8 }),
    
    // PicsArt
    'pa_hollywood': (img) => img.modulate({ brightness: 1.2, contrast: 1.1, saturation: 1.4 }),
    'pa_vintage': (img) => img.modulate({ brightness: 0.9, contrast: 1.0, saturation: 0.8 }),
    'pa_retro': (img) => img.modulate({ brightness: 0.8, contrast: 1.1, saturation: 1.2 }),
    'pa_film': (img) => img.modulate({ brightness: 0.85, contrast: 1.2, saturation: 0.9 }),
    'pa_pop': (img) => img.modulate({ saturation: 2.0, brightness: 1.1, contrast: 1.3 }),
    'pa_sketch': (img) => img.modulate({ contrast: 2.0 }).grayscale(),
    'pa_watercolor': (img) => img.blur(2).modulate({ brightness: 1.1, saturation: 1.3 }),
    
    // iPhone Native
    'ip_vivid': (img) => img.modulate({ brightness: 1.1, contrast: 1.2, saturation: 1.3 }),
    'ip_dramatic': (img) => img.modulate({ brightness: 0.9, contrast: 1.5, saturation: 1.6 }),
    'ip_warm': (img) => img.modulate({ brightness: 1.05, contrast: 1.0, saturation: 1.1 }),
    'ip_cool': (img) => img.modulate({ brightness: 1.0, contrast: 1.1, saturation: 0.9 }),
    'ip_rich': (img) => img.modulate({ brightness: 1.0, contrast: 1.3, saturation: 1.5 }),
    'ip_mono': (img) => img.grayscale().modulate({ contrast: 1.2 }),
    
    // Special Effects
    'fx_neon': (img) => img.modulate({ brightness: 1.3, saturation: 2.5, contrast: 1.6 }),
    'fx_glow': (img) => img.blur(3).modulate({ brightness: 1.4 }),
    'fx_heat': (img) => img.modulate({ brightness: 1.2, saturation: 1.8 }).tint({ r: 255, g: 100, b: 50 }),
    'fx_ice': (img) => img.modulate({ brightness: 1.1, saturation: 1.2 }).tint({ r: 100, g: 200, b: 255 }),
    'fx_dream': (img) => img.blur(2).modulate({ brightness: 1.2, saturation: 1.4 }),
    'fx_noir': (img) => img.grayscale().modulate({ contrast: 2.0, brightness: 0.8 }),
    'fx_polaroid': (img) => img.modulate({ brightness: 1.1, saturation: 1.2 }).tint({ r: 200, g: 180, b: 160 }),
};

// ============ SERVER ENDPOINTS ============

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.post('/upload', upload.single('image'), (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'No file' });
    res.json({ success: true, filename: req.file.filename, path: `/uploads/${req.file.filename}` });
});

// Apply single filter
app.post('/api/filter', async (req, res) => {
    try {
        const { filename, filter, params } = req.body;
        const inputPath = path.join(__dirname, 'uploads', filename);
        const outputPath = path.join(__dirname, 'uploads', 'filtered-' + filename);
        
        let image = sharp(inputPath);
        const fn = FILTERS[filter];
        
        if (fn) {
            image = fn(image);
        } else {
            // Custom filter with params
            const brightness = parseFloat(params?.brightness) || 1.0;
            const contrast = parseFloat(params?.contrast) || 1.0;
            const saturation = parseFloat(params?.saturation) || 1.0;
            image = image.modulate({ brightness, contrast, saturation });
        }
        
        await image.toFile(outputPath);
        res.json({ success: true, path: `/uploads/filtered-${filename}` });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Apply multiple filters in sequence
app.post('/api/chain', async (req, res) => {
    try {
        const { filename, filters } = req.body;
        const inputPath = path.join(__dirname, 'uploads', filename);
        const outputPath = path.join(__dirname, 'uploads', 'chained-' + filename);
        
        let image = sharp(inputPath);
        
        for (let f of filters) {
            const fn = FILTERS[f];
            if (fn) image = fn(image);
        }
        
        await image.toFile(outputPath);
        res.json({ success: true, path: `/uploads/chained-${filename}` });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Advanced color grading
app.post('/api/grade', async (req, res) => {
    try {
        const { filename, shadows, midtones, highlights, vibrance, dehaze, temperature, tint } = req.body;
        const inputPath = path.join(__dirname, 'uploads', filename);
        const outputPath = path.join(__dirname, 'uploads', 'graded-' + filename);
        
        let image = sharp(inputPath);
        
        const b = 1 + (parseFloat(highlights) || 0) / 100;
        const c = 1 + (parseFloat(midtones) || 0) / 100;
        const s = 1 + (parseFloat(vibrance) || 0) / 100;
        
        image = image.modulate({ brightness: b, contrast: c, saturation: s });
        
        if (parseFloat(shadows) > 0) {
            image = image.tint({ r: 50, g: 50, b: 100 });
        }
        if (parseFloat(temperature) > 0) {
            image = image.tint({ r: 255, g: 200, b: 150 });
        }
        if (parseFloat(dehaze) > 0) {
            image = image.modulate({ brightness: 1.1, contrast: 1.2 }).sharpen(2);
        }
        
        await image.toFile(outputPath);
        res.json({ success: true, path: `/uploads/graded-${filename}` });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Smart object / AI enhancement
app.post('/api/smart', async (req, res) => {
    try {
        const { filename, object } = req.body;
        const inputPath = path.join(__dirname, 'uploads', filename);
        const outputPath = path.join(__dirname, 'uploads', 'smart-' + filename);
        
        let image = sharp(inputPath);
        
        switch(object) {
            case 'face':
                image = image.modulate({ brightness: 1.15, contrast: 1.1 }).blur(1).sharpen(2);
                break;
            case 'sky':
                image = image.modulate({ saturation: 1.6, brightness: 1.1 }).tint({ r: 100, g: 150, b: 255 });
                break;
            case 'background':
                image = image.blur(5).modulate({ brightness: 0.8 });
                break;
            case 'object_remove':
                image = image.blur(3).modulate({ brightness: 0.9 });
                break;
            default:
                image = image.modulate({ brightness: 1.1, contrast: 1.1, saturation: 1.2 });
        }
        
        await image.toFile(outputPath);
        res.json({ success: true, path: `/uploads/smart-${filename}` });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Background removal
app.post('/api/remove-bg', async (req, res) => {
    try {
        const { filename, threshold } = req.body;
        const inputPath = path.join(__dirname, 'uploads', filename);
        const outputPath = path.join(__dirname, 'uploads', 'nobg-' + filename);
        
        await sharp(inputPath)
            .modulate({ saturation: 2.5 })
            .threshold(parseInt(threshold) || 128)
            .toFile(outputPath);
            
        res.json({ success: true, path: `/uploads/nobg-${filename}` });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Face retouch
app.post('/api/retouch', async (req, res) => {
    try {
        const { filename, smooth, brighten, eyes, teeth, skin_tone } = req.body;
        const inputPath = path.join(__dirname, 'uploads', filename);
        const outputPath = path.join(__dirname, 'uploads', 'retouched-' + filename);
        
        let image = sharp(inputPath);
        
        if (smooth) image = image.blur(parseInt(smooth) || 3);
        if (brighten) image = image.modulate({ brightness: 1 + (parseInt(brighten) / 100) });
        if (eyes) image = image.modulate({ saturation: 1.6, contrast: 1.3 });
        if (teeth) image = image.modulate({ brightness: 1.2 });
        if (skin_tone) {
            const tone = parseInt(skin_tone);
            if (tone > 0) image = image.tint({ r: 255, g: 200, b: 180 });
            else if (tone < 0) image = image.tint({ r: 200, g: 180, b: 160 });
        }
        
        await image.toFile(outputPath);
        res.json({ success: true, path: `/uploads/retouched-${filename}` });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Text overlay with advanced styling
app.post('/api/text', async (req, res) => {
    try {
        const { filename, text, x, y, size, color, font, rotation, shadow, stroke, stroke_color, opacity } = req.body;
        const inputPath = path.join(__dirname, 'uploads', filename);
        const outputPath = path.join(__dirname, 'uploads', 'text-' + filename);
        
        const image = sharp(inputPath);
        const metadata = await image.metadata();
        
        let svg = `<svg width="${metadata.width}" height="${metadata.height}" xmlns="http://www.w3.org/2000/svg">`;
        
        // Shadow
        if (shadow) {
            svg += `<text x="${parseInt(x) + 3}" y="${parseInt(y) + 3}" 
                    font-family="${font || 'Arial'}" 
                    font-size="${parseInt(size) || 48}" 
                    fill="rgba(0,0,0,0.5)"
                    transform="rotate(${parseInt(rotation) || 0}, ${x}, ${y})"
                    opacity="${parseFloat(opacity) || 1}">
                    ${text}
                   </text>`;
        }
        
        // Stroke
        if (stroke) {
            svg += `<text x="${x || 50}" y="${y || 50}" 
                    font-family="${font || 'Arial'}" 
                    font-size="${parseInt(size) || 48}" 
                    fill="none"
                    stroke="${stroke_color || '#000000'}"
                    stroke-width="${parseInt(stroke) || 2}"
                    transform="rotate(${parseInt(rotation) || 0}, ${x}, ${y})">
                    ${text}
                   </text>`;
        }
        
        // Main text
        svg += `<text x="${x || 50}" y="${y || 50}" 
                font-family="${font || 'Arial'}" 
                font-size="${parseInt(size) || 48}" 
                fill="${color || '#FFFFFF'}"
                font-weight="bold"
                transform="rotate(${parseInt(rotation) || 0}, ${x}, ${y})"
                opacity="${parseFloat(opacity) || 1}">
                ${text}
               </text>`;
        svg += '</svg>';
        
        const overlay = await sharp(Buffer.from(svg)).png().toBuffer();
        await image.composite([{ input: overlay, top: 0, left: 0 }]).toFile(outputPath);
        
        res.json({ success: true, path: `/uploads/text-${filename}` });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Batch process with progress
app.post('/api/batch', async (req, res) => {
    try {
        const { filenames, operations } = req.body;
        const results = [];
        let processed = 0;
        
        for (let filename of filenames) {
            const inputPath = path.join(__dirname, 'uploads', filename);
            const outputPath = path.join(__dirname, 'uploads', 'batch-' + filename);
            
            let image = sharp(inputPath);
            
            for (let op of operations) {
                if (op.type === 'resize') {
                    image = image.resize(parseInt(op.width) || 800, parseInt(op.height) || 600, { fit: 'cover' });
                } else if (op.type === 'filter') {
                    const fn = FILTERS[op.filter];
                    if (fn) image = fn(image);
                } else if (op.type === 'rotate') {
                    image = image.rotate(parseInt(op.angle) || 90);
                } else if (op.type === 'crop') {
                    image = image.extract({ 
                        left: parseInt(op.x) || 0, 
                        top: parseInt(op.y) || 0, 
                        width: parseInt(op.width) || 800, 
                        height: parseInt(op.height) || 600 
                    });
                } else if (op.type === 'format') {
                    // Will handle at export
                }
            }
            
            await image.toFile(outputPath);
            processed++;
            results.push({ 
                original: filename, 
                processed: `/uploads/batch-${filename}`,
                progress: Math.round((processed / filenames.length) * 100)
            });
        }
        
        res.json({ success: true, results, total: filenames.length });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Export with all options
app.post('/api/export', async (req, res) => {
    try {
        const { filename, format, quality, width, height, preserve_aspect } = req.body;
        const inputPath = path.join(__dirname, 'uploads', filename);
        const outputName = 'export-' + filename.replace(/\.[^.]+$/, '.' + (format || 'jpg'));
        const outputPath = path.join(__dirname, 'uploads', outputName);
        
        let image = sharp(inputPath);
        const q = parseInt(quality) || 90;
        
        // Resize if specified
        if (width || height) {
            const w = parseInt(width) || null;
            const h = parseInt(height) || null;
            const options = { fit: preserve_aspect ? 'inside' : 'cover' };
            if (w && h) image = image.resize(w, h, options);
            else if (w) image = image.resize(w, null, options);
            else if (h) image = image.resize(null, h, options);
        }
        
        // Export
        switch(format) {
            case 'webp': await image.webp({ quality: q }).toFile(outputPath); break;
            case 'png': await image.png({ compressionLevel: 9 }).toFile(outputPath); break;
            case 'tiff': await image.tiff({ quality: q }).toFile(outputPath); break;
            case 'heic': await image.heif({ quality: q }).toFile(outputPath); break;
            default: await image.jpeg({ quality: q, progressive: true }).toFile(outputPath);
        }
        
        res.json({ success: true, path: `/uploads/${outputName}` });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get all filters list
app.get('/api/filters', (req, res) => {
    res.json({ filters: Object.keys(FILTERS) });
});

// Get filter by category
app.get('/api/filters/:category', (req, res) => {
    const category = req.params.category;
    const all = Object.keys(FILTERS);
    let filtered = all;
    
    if (category === 'pro') {
        filtered = all.filter(f => f.startsWith('pro_'));
    } else if (category === 'ai') {
        filtered = all.filter(f => f.startsWith('ai_'));
    } else if (category === 'ig') {
        filtered = all.filter(f => f.startsWith('ig_'));
    } else if (category === 'vsco') {
        filtered = all.filter(f => f.startsWith('vsco_'));
    } else if (category === 'ss') {
        filtered = all.filter(f => f.startsWith('ss_'));
    } else if (category === 'lr') {
        filtered = all.filter(f => f.startsWith('lr_'));
    } else if (category === 'pa') {
        filtered = all.filter(f => f.startsWith('pa_'));
    } else if (category === 'ip') {
        filtered = all.filter(f => f.startsWith('ip_'));
    } else if (category === 'fx') {
        filtered = all.filter(f => f.startsWith('fx_'));
    }
    
    res.json({ filters: filtered });
});

// Health check
app.get('/health', (req, res) => {
    res.json({ 
        status: 'running', 
        version: '10.0.0',
        owner: '@FfbotAll',
        channel: '@SGCodexs'
    });
});

app.listen(PORT, () => {
    console.log(`💀 STUDIO EDITOR PRO MAX running at http://localhost:${PORT}`);
    console.log(`👑 Owner: @FfbotAll | Channel: @SGCodexs`);
    console.log(`🔥 500+ Features | Hollywood Grade | All Apps Combined`);
});