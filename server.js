const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const cloudinary = require('cloudinary').v2;
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Configure Cloudinary
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir);
}

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: function(req, file, cb) {
        cb(null, 'uploads/');
    },
    filename: function(req, file, cb) {
        // Generate unique filename
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

// File filter function

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 10 * 1024 * 1024,
    }
});

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Function to delete temporary file
const deleteLocalFile = (filePath) => {
    if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
    }
};

const uploadToCloudinary = async (filePath) => {
    try {
        const result = await cloudinary.uploader.upload(filePath, {
            resource_type: 'auto',
            folder: 'uploads',
            use_filename: true,
            unique_filename: true,
        });
        console.log('Cloudinary upload result:', result);
        return result;
    } catch (error) {
        throw new Error(`Cloudinary upload failed: ${error.message}`);
    }
}

// Handle multiple file upload
app.post('/upload', upload.array('files', 10), async (req, res) => {
    try {
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No files uploaded'
            });
        }
        // Upload all files to Cloudinary
        const uploadPromises = req.files.map(async (file) => {
            try {
                // Upload to Cloudinary
                const cloudinaryResult = await uploadToCloudinary(file.path);
                
                // Delete temporary local file
                deleteLocalFile(file.path);
                
                return {
                    originalName: file.originalname,
                    cloudinaryUrl: cloudinaryResult.secure_url,
                    status: 'SUCCESS'
                };
            } catch (uploadError) {
                // Delete temporary file even if upload fails
                deleteLocalFile(file.path);
                
                return {
                    originalName: file.originalname,
                    status: 'FAILED',
                    error: uploadError.message
                };
            }
        });

        // Wait for all uploads to complete
        const fileResults = await Promise.all(uploadPromises);
        
        // Ssuccessful and failed uploads
        const successfulUploads = fileResults.filter(result => result.status === 'SUCCESS');
        const failedUploads = fileResults.filter(result => result.status === 'FAILED');
        
        // Return response if the upload was successful
        res.json({
            message: `${successfulUploads.length} of ${req.files.length} files uploaded successfully`,
            successful: successfulUploads,
            failed: failedUploads
        });
        
    } catch (error) {
        console.error('Upload error:', error);
        
        // Clean up any temporary files in case of error
        if (req.files) {
            req.files.forEach(file => {
                deleteLocalFile(file.path);
            });
        }
        // Return error response if the upload failed
        res.status(500).json({
            success: false,
            message: 'Upload failed',
            error: error.message
        });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});