// Storage service for Cloudflare R2 operations
import {
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { r2Client, r2Config } from '../config/storage.js';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';
import crypto from 'crypto';

export async function generatePresignedUploadUrl(userId, fileName, contentType, fileSize) {
  // Validate file size
  if (fileSize > env.upload.maxSize) {
    throw new AppError('File size exceeds 25 MB limit', 400, 'FILE_TOO_LARGE');
  }

  // Validate content type
  if (!env.upload.allowedMimeTypes.includes(contentType)) {
    throw new AppError('Only PDF files are allowed', 400, 'INVALID_FILE_TYPE');
  }

  // Generate a unique key under pending/<userId>/
  const timestamp = Date.now();
  const randomSuffix = crypto.randomBytes(8).toString('hex');
  const extension = fileName.substring(fileName.lastIndexOf('.')) || '.pdf';
  const key = `${env.upload.pendingPrefix}${userId}/${timestamp}-${randomSuffix}${extension}`;

  const command = new PutObjectCommand({
    Bucket: r2Config.bucket,
    Key: key,
    ContentType: contentType,
    ContentLength: fileSize,
    // Explicitly disable checksum
    ChecksumAlgorithm: undefined,
  });

  const uploadUrl = await getSignedUrl(r2Client, command, {
    expiresIn: 3600, // 1 hour
    signingOptions: {
      // Disable checksum calculation for presigned URLs
      checksumAlgorithm: false,
    },
  });

  return { uploadUrl, key };
}

export async function generatePresignedViewUrl(key) {
  const command = new GetObjectCommand({
    Bucket: r2Config.bucket,
    Key: key,
    ResponseContentDisposition: 'inline',
    ResponseContentType: 'application/pdf',
  });

  const viewUrl = await getSignedUrl(r2Client, command, {
    expiresIn: 3600, // 1 hour
  });
  return viewUrl;
}

export async function generatePresignedDownloadUrl(key, fileName) {
  const command = new GetObjectCommand({
    Bucket: r2Config.bucket,
    Key: key,
    ResponseContentDisposition: `attachment; filename="${fileName}"`,
  });

  const downloadUrl = await getSignedUrl(r2Client, command, {
    expiresIn: 3600,
    signingOptions: { checksumAlgorithm: false },
  });
  return downloadUrl;
}

export async function verifyFileExists(key) {
  try {
    const command = new HeadObjectCommand({
      Bucket: r2Config.bucket,
      Key: key,
    });
    await r2Client.send(command);
    return true;
  } catch (err) {
    if (err.name === 'NotFound' || err.$metadata?.httpStatusCode === 404) {
      return false;
    }
    throw err;
  }
}

export async function getFileMetadata(key) {
  const command = new HeadObjectCommand({
    Bucket: r2Config.bucket,
    Key: key,
  });
  const response = await r2Client.send(command);
  return {
    contentLength: response.ContentLength,
    contentType: response.ContentType,
    lastModified: response.LastModified,
    etag: response.ETag,
  };
}

export async function deleteFile(key) {
  const command = new DeleteObjectCommand({
    Bucket: r2Config.bucket,
    Key: key,
  });
  await r2Client.send(command);
}

export async function computeFileHash(key) {
  const command = new GetObjectCommand({
    Bucket: r2Config.bucket,
    Key: key,
  });

  const response = await r2Client.send(command);
  const stream = response.Body;

  const hash = crypto.createHash('sha256');
  for await (const chunk of stream) {
    hash.update(chunk);
  }
  return hash.digest('hex');
}

export async function validatePdfHeader(key) {
  const command = new GetObjectCommand({
    Bucket: r2Config.bucket,
    Key: key,
    Range: 'bytes=0-4',
  });

  const response = await r2Client.send(command);
  const stream = response.Body;

  let buffer = Buffer.alloc(0);
  for await (const chunk of stream) {
    buffer = Buffer.concat([buffer, chunk]);
    if (buffer.length >= 5) break;
  }

  // Check for %PDF- header
  return buffer.subarray(0, 5).toString() === '%PDF-';
}

export function getPublicUrl(key) {
  return `${r2Config.publicUrl}/${key}`;
}

export function getPendingKey(userId, fileName) {
  const timestamp = Date.now();
  const randomSuffix = crypto.randomBytes(8).toString('hex');
  const extension = fileName.substring(fileName.lastIndexOf('.')) || '.pdf';
  return `${env.upload.pendingPrefix}${userId}/${timestamp}-${randomSuffix}${extension}`;
}