// Paper controller
import {
  getPapers,
  getPaperById,
  getPaperByFileHash,
  incrementDownloadCount,
  deletePaper,
  getPapersByUploader,
  getFlaggedPapers,
  updatePaperStatus,
  getPaperYears,
  getPaperExamTypes,
} from '../models/paper.js';
import { paperFileService } from '../services/paperFileService.js';
import { votePaper, unvotePaper, hasUserVotedPaper } from '../models/vote.js';
import {
  createReport,
  getUnresolvedReportCount,
  hasUserReportedPaper,
} from '../models/report.js';
import { NotFoundError, AuthorizationError, ConflictError } from '../middleware/errorHandler.js';

export const paperController = {
  // GET /api/papers - List papers with filters
  async getPapers(req, res, next) {
    try {
      const filters = {
        departmentId: req.query.departmentId,
        courseId: req.query.courseId,
        year: req.query.year ? parseInt(req.query.year, 10) : undefined,
        examType: req.query.examType,
        hasSolutions: req.query.hasSolutions === 'true' ? true : req.query.hasSolutions === 'false' ? false : undefined,
        uploaderId: req.query.uploaderId,
        status: req.query.status || 'published',
        search: req.query.search,
        page: parseInt(req.query.page, 10) || 1,
        limit: parseInt(req.query.limit, 10) || 20,
        sort: req.query.sort || 'newest',
      };

      // Non-moderators can only see published papers
      if (req.user && (req.user.role === 'moderator' || req.user.role === 'admin')) {
        // They can see all statuses if they specify
      } else {
        filters.status = 'published';
      }

      const result = await getPapers(filters);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  // GET /api/papers/:id - Get paper details
  async getPaperById(req, res, next) {
    try {
      const { id } = req.params;
      const paper = await getPaperById(id);

      if (!paper) {
        throw new NotFoundError('Paper');
      }

      // Check if paper is accessible
      if (paper.status !== 'published') {
        if (!req.user || (req.user.role !== 'moderator' && req.user.role !== 'admin' && req.user.id !== paper.uploader_id)) {
          throw new NotFoundError('Paper');
        }
      }

      // Check if user has voted
      let hasVoted = false;
      let hasReported = false;
      if (req.user) {
        hasVoted = await hasUserVotedPaper(paper.id, req.user.id);
        hasReported = await hasUserReportedPaper(paper.id, req.user.id);
      }

      res.json({ paper, hasVoted, hasReported });
    } catch (err) {
      next(err);
    }
  },

  // POST /api/papers/upload-url - Get presigned upload URL
  async getUploadUrl(req, res, next) {
    try {
      const { fileName, contentType, fileSize } = req.body;
      const result = await paperFileService.getUploadUrl(req.user.id, fileName, contentType, fileSize);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  // POST /api/papers - Create paper record after upload
  async createPaper(req, res, next) {
    try {
      const paper = await paperFileService.completeUpload(req.user.id, req.body);
      res.status(201).json({ paper });
    } catch (err) {
      next(err);
    }
  },

  // GET /api/papers/:id/view - Get inline view URL for PDF preview
  async viewPaper(req, res, next) {
    try {
      const { id } = req.params;
      const paper = await getPaperById(id);

      if (!paper) {
        throw new NotFoundError('Paper');
      }

      if (paper.status !== 'published') {
        if (!req.user || (req.user.role !== 'moderator' && req.user.role !== 'admin' && req.user.id !== paper.uploader_id)) {
          throw new NotFoundError('Paper');
        }
      }

      const viewUrl = await paperFileService.getViewUrl(paper.file_key);
      res.json({ viewUrl });
    } catch (err) {
      next(err);
    }
  },

  // POST /api/papers/:id/download - Increment download count and get download URL
  async downloadPaper(req, res, next) {
    try {
      const { id } = req.params;
      const paper = await getPaperById(id);

      if (!paper) {
        throw new NotFoundError('Paper');
      }

      if (paper.status !== 'published') {
        throw new NotFoundError('Paper');
      }

      // Increment download count
      await incrementDownloadCount(id);

      // Generate download URL
      const fileName = `${paper.course_code}-${paper.year}-${paper.exam_type}${paper.has_solutions ? '-solutions' : ''}.pdf`;
      const downloadUrl = await paperFileService.getDownloadUrl(paper.file_key, fileName);

      res.json({ downloadUrl });
    } catch (err) {
      next(err);
    }
  },

  // POST /api/papers/:id/view - Get inline view URL (for preview)
  async viewPaper(req, res, next) {
    try {
      const { id } = req.params;
      const paper = await getPaperById(id);

      if (!paper) {
        throw new NotFoundError('Paper');
      }

      if (paper.status !== 'published') {
        throw new NotFoundError('Paper');
      }

      // Generate view URL (inline disposition)
      const viewUrl = await paperFileService.getViewUrl(paper.file_key);

      res.json({ viewUrl });
    } catch (err) {
      next(err);
    }
  },

  // PUT /api/papers/:id/vote - Upvote paper
  async votePaper(req, res, next) {
    try {
      const { id } = req.params;

      const paper = await getPaperById(id);
      if (!paper || paper.status !== 'published') {
        throw new NotFoundError('Paper');
      }

      try {
        await votePaper(id, req.user.id);
      } catch (err) {
        if (err.message === 'ALREADY_VOTED') {
          throw new ConflictError('Already voted');
        }
        throw err;
      }

      res.json({ success: true });
    } catch (err) {
      next(err);
    }
  },

  // DELETE /api/papers/:id/vote - Remove upvote
  async unvotePaper(req, res, next) {
    try {
      const { id } = req.params;

      const paper = await getPaperById(id);
      if (!paper) {
        throw new NotFoundError('Paper');
      }

      try {
        await unvotePaper(id, req.user.id);
      } catch (err) {
        if (err.message === 'NOT_VOTED') {
          throw new ConflictError('Not voted');
        }
        throw err;
      }

      res.json({ success: true });
    } catch (err) {
      next(err);
    }
  },

  // POST /api/papers/:id/reports - Report paper
  async reportPaper(req, res, next) {
    try {
      const { id } = req.params;
      const { reason } = req.body;

      const paper = await getPaperById(id);
      if (!paper || paper.status !== 'published') {
        throw new NotFoundError('Paper');
      }

      // Check if user already reported
      const hasReported = await hasUserReportedPaper(id, req.user.id);
      if (hasReported) {
        throw new ConflictError('You have already reported this paper');
      }

      await createReport({ paperId: id, reporterId: req.user.id, reason });

      // Check if paper should be flagged (trigger handles this, but we can also check)
      const unresolvedCount = await getUnresolvedReportCount(id);

      res.status(201).json({ success: true, unresolvedReports: unresolvedCount });
    } catch (err) {
      next(err);
    }
  },

  // DELETE /api/papers/:id - Delete paper (owner or moderator)
  async deletePaper(req, res, next) {
    try {
      const { id } = req.params;

      const result = await deletePaper(id, req.user.id, req.user.role);

      // Delete file from R2
      await paperFileService.deletePaperFile(result.fileKey);

      res.json({ success: true });
    } catch (err) {
      if (err.message === 'NOT_FOUND') {
        return next(new NotFoundError('Paper'));
      }
      if (err.message === 'FORBIDDEN') {
        return next(new AuthorizationError());
      }
      next(err);
    }
  },

  // GET /api/papers/meta/years - Get available years
  async getYears(req, res, next) {
    try {
      const years = await getPaperYears();
      res.json({ years });
    } catch (err) {
      next(err);
    }
  },

  // GET /api/papers/meta/exam-types - Get available exam types
  async getExamTypes(req, res, next) {
    try {
      const examTypes = await getPaperExamTypes();
      res.json({ examTypes });
    } catch (err) {
      next(err);
    }
  },

  // GET /api/papers/user/me - Get current user's papers
  async getMyPapers(req, res, next) {
    try {
      const page = parseInt(req.query.page, 10) || 1;
      const limit = parseInt(req.query.limit, 10) || 20;
      const result = await getPapersByUploader(req.user.id, { page, limit });
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
};