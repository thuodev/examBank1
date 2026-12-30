// Paper file service - handles the upload pipeline
import {
  generatePresignedUploadUrl,
  verifyFileExists,
  validatePdfHeader,
  getFileMetadata,
  computeFileHash,
  deleteFile,
  generatePresignedViewUrl,
  generatePresignedDownloadUrl,
} from './storageService.js';
import { getPaperByFileHash, createPaper } from '../models/paper.js';
import { AppError } from '../middleware/errorHandler.js';

export const paperFileService = {
  // Step 1: Generate presigned upload URL
  async getUploadUrl(userId, fileName, contentType, fileSize) {
    return generatePresignedUploadUrl(userId, fileName, contentType, fileSize);
  },

  // Step 2-6: Complete the upload - verify, check hash, create paper record
  async completeUpload(userId, paperData) {
    const { courseId, year, examType, hasSolutions, fileKey, fileHash, requestId } = paperData;

    // Verify the file key belongs to this user (starts with pending/<userId>/)
    const expectedPrefix = `pending/${userId}/`;
    if (!fileKey.startsWith(expectedPrefix)) {
      throw new AppError('Invalid file key', 403, 'INVALID_FILE_KEY');
    }

    // Verify file exists in R2
    const exists = await verifyFileExists(fileKey);
    if (!exists) {
      throw new AppError('File not found in storage', 404, 'FILE_NOT_FOUND');
    }

    // Validate PDF header
    const isPdf = await validatePdfHeader(fileKey);
    if (!isPdf) {
      // Delete the invalid file
      await deleteFile(fileKey);
      throw new AppError('File is not a valid PDF', 400, 'INVALID_PDF');
    }

    // Get file metadata and verify size
    const metadata = await getFileMetadata(fileKey);
    if (metadata.contentLength > 25 * 1024 * 1024) {
      await deleteFile(fileKey);
      throw new AppError('File size exceeds 25 MB limit', 400, 'FILE_TOO_LARGE');
    }

    // Compute SHA-256 hash server-side
    const computedHash = await computeFileHash(fileKey);
    if (computedHash !== fileHash) {
      await deleteFile(fileKey);
      throw new AppError('File hash mismatch', 400, 'HASH_MISMATCH');
    }

    // Check for duplicate hash
    const existingPaper = await getPaperByFileHash(fileHash);
    if (existingPaper) {
      // Delete the duplicate file
      await deleteFile(fileKey);
      throw new AppError('Duplicate paper detected', 409, 'DUPLICATE_PAPER', {
        existingPaperId: existingPaper.id,
      });
    }

    // All checks passed - create paper record
    try {
      const paper = await createPaper({
        courseId,
        uploaderId: userId,
        year,
        examType,
        hasSolutions,
        fileKey,
        fileHash,
        requestId,
      });
      return paper;
    } catch (err) {
      // If database insert fails, delete the file
      await deleteFile(fileKey);
      throw err;
    }
  },

  // Generate view URL for published papers
  async getViewUrl(fileKey) {
    return generatePresignedViewUrl(fileKey);
  },

  // Generate download URL
  async getDownloadUrl(fileKey, fileName) {
    return generatePresignedDownloadUrl(fileKey, fileName);
  },

  // Delete paper file (used when paper is removed)
  async deletePaperFile(fileKey) {
    await deleteFile(fileKey);
  },
};