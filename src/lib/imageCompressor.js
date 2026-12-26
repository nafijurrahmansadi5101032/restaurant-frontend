const MAX_RAW_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const TARGET_MAX_BYTES = 300 * 1024; // 300 KB
const MAX_DIMENSION = 1280;
const MIN_DIMENSION = 480;

function loadImageFromFile(file) {
    return new Promise((resolve, reject) => {
        const objectUrl = URL.createObjectURL(file);
        const img = new Image();

        img.onload = () => {
            URL.revokeObjectURL(objectUrl);
            resolve(img);
        };

        img.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            reject(new Error("Could not read the selected image file."));
        };

        img.src = objectUrl;
    });
}

function canvasToWebPBlob(canvas, quality) {
    return new Promise((resolve, reject) => {
        canvas.toBlob(
            (blob) => {
                if (!blob) {
                    reject(new Error("Failed to encode image as WebP."));
                    return;
                }
                resolve(blob);
            },
            "image/webp",
            quality
        );
    });
}

function getScaledDimensions(width, height, maxDim) {
    if (width <= maxDim && height <= maxDim) {
        return { width, height };
    }
    const scale = maxDim / Math.max(width, height);
    return {
        width: Math.max(1, Math.round(width * scale)),
        height: Math.max(1, Math.round(height * scale)),
    };
}

function toWebPFileName(originalName) {
    const base = (originalName || "image").replace(/\.[^/.]+$/, "");
    return `${base || "image"}.webp`;
}

/**
 * Validates an image file (type image/* and size <= 10 MB) and compresses it
 * to WebP format at <= 300 KB using the browser Canvas API.
 */
export async function compressImageToWebP(file) {
    if (!file || !file.type || !file.type.startsWith("image/")) {
        throw new Error("Please select a valid image file.");
    }

    if (file.size > MAX_RAW_SIZE_BYTES) {
        throw new Error("Image size must be 10 MB or smaller.");
    }

    const img = await loadImageFromFile(file);
    const naturalWidth = img.naturalWidth || img.width;
    const naturalHeight = img.naturalHeight || img.height;

    if (!naturalWidth || !naturalHeight) {
        throw new Error("Invalid image dimensions.");
    }

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) {
        throw new Error("Canvas image processing is not supported in this browser.");
    }

    const dimensionSteps = [MAX_DIMENSION, 1024, 800, 640, MIN_DIMENSION];
    const qualitySteps = [0.85, 0.75, 0.65, 0.55, 0.45, 0.35];

    let bestBlob = null;
    let lastDimKey = "";

    for (const maxDim of dimensionSteps) {
        const { width, height } = getScaledDimensions(
            naturalWidth,
            naturalHeight,
            maxDim
        );
        const dimKey = `${width}x${height}`;
        if (dimKey === lastDimKey) {
            continue;
        }
        lastDimKey = dimKey;

        canvas.width = width;
        canvas.height = height;
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        for (const quality of qualitySteps) {
            const blob = await canvasToWebPBlob(canvas, quality);
            bestBlob = blob;
            if (blob.size <= TARGET_MAX_BYTES) {
                return new File([blob], toWebPFileName(file.name), {
                    type: "image/webp",
                    lastModified: Date.now(),
                });
            }
        }
    }

    if (!bestBlob) {
        throw new Error("Failed to compress image.");
    }

    return new File([bestBlob], toWebPFileName(file.name), {
        type: "image/webp",
        lastModified: Date.now(),
    });
}
