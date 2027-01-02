// Upload page
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { papersApi } from '../api/papers';
import { coursesApi } from '../api/courses';
import { departmentsApi } from '../api/departments';
import { useToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import { Modal } from '../components/Modal';
import { PDFDocument } from 'pdf-lib';

export function Upload() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();

  // Redirect if not authenticated
  if (!isAuthenticated) {
    return null; // ProtectedRoute will handle redirect
  }

  // Form state
  const [step, setStep] = useState(1); // 1: select files, 2: details, 3: uploading
  const [files, setFiles] = useState([]);
  const [mergedPdf, setMergedPdf] = useState(null);
  const [fileError, setFileError] = useState('');

  const [formData, setFormData] = useState({
    courseId: '',
    year: new Date().getFullYear(),
    examType: 'Main',
    hasSolutions: false,
    requestId: '',
  });

  const [departments, setDepartments] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loadingCourses, setLoadingCourses] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState(null);
  const [showMergeModal, setShowMergeModal] = useState(false);
  const [merging, setMerging] = useState(false);

  const fileInputRef = useRef(null);

  // Load departments on mount
  useEffect(() => {
    departmentsApi.getAll().then(res => setDepartments(res.data.departments)).catch(() => {});
  }, []);

  // Load courses when department changes
  useEffect(() => {
    if (!formData.departmentId) {
      setCourses([]);
      return;
    }
    let active = true;
    setLoadingCourses(true);
    coursesApi.getAll({ departmentId: formData.departmentId, limit: 200 })
      .then(res => {
        if (active) setCourses(res.data.data);
      })
      .catch(() => {
        if (active) toast.error('Failed to load courses');
      })
      .finally(() => {
        if (active) setLoadingCourses(false);
      });
    return () => { active = false; };
  }, [formData.departmentId, toast]);

  // Handle file selection
  const handleFilesChange = (e) => {
    const newFiles = Array.from(e.target.files);
    validateFiles(newFiles);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.currentTarget.classList.add('drag-over');
  };

  const handleDragLeave = (e) => {
    e.currentTarget.classList.remove('drag-over');
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.currentTarget.classList.remove('drag-over');
    const newFiles = Array.from(e.dataTransfer.files);
    validateFiles(newFiles);
  };

  const validateFiles = (newFiles) => {
    const validFiles = [];
    let error = '';

    for (const file of newFiles) {
      if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
        // Check if it's an image
        if (file.type.startsWith('image/')) {
          validFiles.push(file);
        } else {
          error = `${file.name}: Only PDF and image files are allowed`;
          break;
        }
      } else if (file.size > 25 * 1024 * 1024) {
        error = `${file.name}: File size exceeds 25 MB limit`;
        break;
      } else {
        validFiles.push(file);
      }
    }

    if (error) {
      setFileError(error);
      return;
    }

    // Check total size
    const totalSize = validFiles.reduce((sum, f) => sum + f.size, 0);
    if (totalSize > 25 * 1024 * 1024) {
      setFileError('Total file size exceeds 25 MB limit');
      return;
    }

    setFiles(validFiles);
    setFileError('');
    setUploadError(null);
    setMergedPdf(null); // Reset merged PDF
  };

  // Merge images into PDF
  const mergeImagesToPdf = async () => {
    if (files.length === 0) return;
    if (files.length === 1 && files[0].type === 'application/pdf') {
      setMergedPdf(files[0]);
      setShowMergeModal(false);
      setStep(2);
      return;
    }

    setMerging(true);
    try {
      const pdfDoc = await PDFDocument.create();

      for (const file of files) {
        if (file.type === 'application/pdf') {
          const pdfBytes = await file.arrayBuffer();
          const srcDoc = await PDFDocument.load(pdfBytes);
          const pages = await pdfDoc.copyPages(srcDoc, srcDoc.getPageIndices());
          pages.forEach(page => pdfDoc.addPage(page));
        } else if (file.type.startsWith('image/')) {
          const imageBytes = await file.arrayBuffer();
          let image;
          if (file.type === 'image/jpeg' || file.type === 'image/jpg') {
            image = await pdfDoc.embedJpg(imageBytes);
          } else if (file.type === 'image/png') {
            image = await pdfDoc.embedPng(imageBytes);
          } else {
            throw new Error(`Unsupported image format: ${file.type}`);
          }

          const page = pdfDoc.addPage();
          const { width, height } = image.scale(1);
          const pageWidth = page.getWidth();
          const pageHeight = page.getHeight();

          // Scale to fit A4 with margins
          const margin = 40;
          const maxWidth = pageWidth - 2 * margin;
          const maxHeight = pageHeight - 2 * margin;
          const scale = Math.min(maxWidth / width, maxHeight / height, 1);

          const scaledWidth = width * scale;
          const scaledHeight = height * scale;
          const x = (pageWidth - scaledWidth) / 2;
          const y = (pageHeight - scaledHeight) / 2;

          page.drawImage(image, { x, y, width: scaledWidth, height: scaledHeight });
        }
      }

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      const mergedFile = new File([blob], 'merged-exam.pdf', { type: 'application/pdf' });
      setMergedPdf(mergedFile);
      setShowMergeModal(false);
      setStep(2);
    } catch (err) {
      toast.error('Failed to merge files: ' + err.message);
    } finally {
      setMerging(false);
    }
  };

  // Upload to R2
  const uploadToR2 = async (file) => {
    try {
      // Get presigned URL
      const urlRes = await papersApi.getUploadUrl({
        fileName: file.name,
        contentType: file.type,
        fileSize: file.size,
      });

      const { uploadUrl, key } = urlRes.data;

      // Upload to R2
      const uploadRes = await fetch(uploadUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': file.type,
        },
        body: file,
      });

      if (!uploadRes.ok) {
        throw new Error(`Storage returned HTTP ${uploadRes.status}`);
      }

      return key;
    } catch (err) {
      throw new Error('Upload to storage failed: ' + err.message);
    }
  };

  // Complete upload
  const completeUpload = async (fileKey, file) => {
    // Compute hash client-side for duplicate detection (server will verify)
    const fileHash = await computeSha256(file);

    await papersApi.create({
      courseId: formData.courseId,
      year: formData.year,
      examType: formData.examType,
      hasSolutions: formData.hasSolutions,
      fileKey,
      fileHash,
      requestId: formData.requestId || undefined,
    });
  };

  const computeSha256 = async (file) => {
    const buffer = await file.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
    return Array.from(new Uint8Array(hashBuffer))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.courseId) {
      toast.error('Please select a course');
      return;
    }

    if (!mergedPdf && files.length === 0) {
      toast.error('Please select a file');
      return;
    }

    const fileToUpload = mergedPdf || files[0];
    setUploading(true);
    setUploadProgress(0);
    setUploadError(null);

    try {
      // Step 1: Upload to R2
      setUploadProgress(30);
      const fileKey = await uploadToR2(fileToUpload);

      // Step 2: Complete upload
      setUploadProgress(70);
      await completeUpload(fileKey, fileToUpload);

      setUploadProgress(100);
      toast.success('Paper uploaded successfully!');
      navigate('/browse');
    } catch (err) {
      const apiError = err.response?.data?.error;
      const apiMessage = err.response?.data?.message;
      const isDuplicate =
        apiError === 'DUPLICATE_PAPER' ||
        apiError === 'CONFLICT' ||
        err.response?.status === 409;

      if (isDuplicate) {
        const existingPaperId = err.response?.data?.details?.existingPaperId || null;
        const message = 'This exact paper has already been uploaded to ExamBank.';
        setUploadError({ type: 'duplicate', message, existingPaperId });
        toast.warning(message, 7000);
      } else {
        const message = apiMessage || err.message || 'Upload failed';
        setUploadError({ type: 'error', message, existingPaperId: null });
        toast.error(message, 7000);
      }
    } finally {
      setUploading(false);
    }
  };

  const handleBack = () => {
    if (step === 2) setStep(1);
    else if (step === 3) setStep(2);
  };

  return (
    <main className="main-content">
      <div className="container">
        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            {[
              { num: 1, label: 'Files', desc: 'Select PDF or images' },
              { num: 2, label: 'Details', desc: 'Course, year, type' },
              { num: 3, label: 'Upload', desc: 'Submit to library' },
            ].map((s, i) => (
              <div key={s.num} className="flex flex-col items-center flex-1 relative">
                {i < 2 && (
                  <div className="absolute top-5 left-1/2 w-full h-1 bg-gray-200 z-0" />
                )}
                <div className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center font-semibold transition-all ${
                  step >= s.num ? 'bg-ink text-paper' : 'bg-gray-200 text-gray-500'
                }`}>
                  {step > s.num ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  ) : s.num}
                </div>
                <span className="text-sm mt-2 text-center font-medium">{s.label}</span>
                <span className="text-xs text-gray-500 text-center">{s.desc}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Step 1: File Selection */}
        {step === 1 && (
          <div className="card">
            <div className="p-6">
              <h2 className="text-xl font-heading mb-2">Select Files</h2>
              <p className="text-gray-600 mb-6">Choose a PDF or multiple images (JPG/PNG). Images will be merged into a single A4 PDF.</p>

              <div
                className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                  fileError ? 'border-red' : 'border-gray-300 hover:border-amber'
                }`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  id="file-upload"
                  accept=".pdf,image/*"
                  multiple
                  onChange={handleFilesChange}
                  className="visually-hidden"
                  disabled={uploading}
                />
                <label htmlFor="file-upload" className="cursor-pointer">
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mx-auto text-gray-400 mb-4">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                  </svg>
                  <p className="text-lg font-medium text-ink mb-1">Drag & drop files here, or click to browse</p>
                  <p className="text-sm text-gray-500">PDF, JPG, PNG • Max 25 MB total</p>
                </label>
              </div>

              {fileError && (
                <p className="text-red mt-4 text-center">{fileError}</p>
              )}

              {files.length > 0 && (
                <div className="mt-6">
                  <h3 className="font-medium mb-3">Selected Files ({files.length})</h3>
                  <ul className="space-y-2 max-h-60 overflow-y-auto">
                    {files.map((file, i) => (
                      <li key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center gap-3">
                          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                            className={file.type === 'application/pdf' ? 'text-red' : 'text-green'}
                          >
                            {file.type === 'application/pdf' ? (
                              <>
                                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                <polyline points="14 2 14 8 20 8" />
                                <line x1="16" y1="13" x2="8" y2="13" />
                                <line x1="16" y1="17" x2="8" y2="17" />
                              </>
                            ) : (
                              <>
                                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                                <circle cx="8.5" cy="8.5" r="1.5" />
                                <polyline points="21 15 16 10 5 21" />
                              </>
                            )}
                          </svg>
                          <div>
                            <p className="font-medium truncate max-w-xs">{file.name}</p>
                            <p className="text-xs text-gray-500">
                              {(file.size / 1024 / 1024).toFixed(2)} MB • {file.type === 'application/pdf' ? 'PDF' : 'Image'}
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            const newFiles = files.filter((_, idx) => idx !== i);
                            validateFiles(newFiles);
                          }}
                          className="text-gray-400 hover:text-red p-1"
                          aria-label="Remove file"
                        >
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                          </svg>
                        </button>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4 flex justify-end">
                    <button
                      onClick={() => setShowMergeModal(true)}
                      className="btn btn-primary"
                      disabled={merging}
                    >
                      {merging ? (
                        <>
                          <div className="spinner" style={{ width: 18, height: 18 }} />
                          Merging...
                        </>
                      ) : (
                        files.length === 1 && files[0].type === 'application/pdf'
                          ? 'Continue with PDF'
                          : `Merge ${files.length} Files & Continue`
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Step 2: Details */}
        {step === 2 && (
          <form onSubmit={handleSubmit} className="card">
            <div className="p-6">
              <h2 className="text-xl font-heading mb-2">Paper Details</h2>
              <p className="text-gray-600 mb-6">Provide information about the exam paper.</p>

              <div className="grid md:grid-2 gap-4 mb-4">
                <div>
                  <label htmlFor="department" className="form-label">Department</label>
                  <select
                    id="department"
                    value={formData.departmentId || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, departmentId: e.target.value, courseId: '' }))}
                    className="form-input"
                  >
                    <option value="">Select Department</option>
                    {departments.map(d => (
                      <option key={d.id} value={d.id}>{d.name} ({d.code})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="course" className="form-label">Course *</label>
                  <select
                    id="course"
                    value={formData.courseId || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, courseId: e.target.value }))}
                    className="form-input"
                    disabled={loadingCourses || courses.length === 0}
                    required
                  >
                    <option value="">Select Course</option>
                    {courses.map(c => (
                      <option key={c.id} value={c.id}>{c.code} - {c.title}</option>
                    ))}
                    {loadingCourses && <option value="" disabled>Loading...</option>}
                  </select>
                  <p className="help-text">Select department first to load courses</p>
                </div>
              </div>

              <div className="grid md:grid-3 gap-4 mb-4">
                <div>
                  <label htmlFor="year" className="form-label">Year *</label>
                  <input
                    id="year"
                    type="number"
                    value={formData.year}
                    onChange={(e) => setFormData(prev => ({ ...prev, year: parseInt(e.target.value) || 0 }))}
                    min={2000}
                    max={new Date().getFullYear() + 1}
                    className="form-input"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="examType" className="form-label">Exam Type *</label>
                  <select
                    id="examType"
                    value={formData.examType}
                    onChange={(e) => setFormData(prev => ({ ...prev, examType: e.target.value }))}
                    className="form-input"
                    required
                  >
                    <option value="CAT">CAT</option>
                    <option value="Main">Main</option>
                    <option value="Supplementary">Supplementary</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="flex items-end">
                  <label className="flex items-center gap-2 cursor-pointer" style={{ minHeight: '48px', marginBottom: 0 }}>
                    <input
                      type="checkbox"
                      checked={formData.hasSolutions}
                      onChange={(e) => setFormData(prev => ({ ...prev, hasSolutions: e.target.checked }))}
                      style={{ width: '20px', height: '20px', minHeight: '20px', padding: 0, flexShrink: 0 }}
                    />
                    <span className="text-sm font-medium" style={{ whiteSpace: 'nowrap' }}>Has Solutions</span>
                  </label>
                </div>
              </div>

              <div className="mb-6">
                <label htmlFor="requestId" className="form-label">Fulfill Request (Optional)</label>
                <input
                  id="requestId"
                  type="text"
                  value={formData.requestId}
                  onChange={(e) => setFormData(prev => ({ ...prev, requestId: e.target.value }))}
                  placeholder="Paste request ID to mark as fulfilled"
                  className="form-input"
                />
                <p className="help-text">If this paper fulfills a wanted request, paste the request ID here</p>
              </div>

              {/* File preview */}
              <div className="p-4 bg-gray-50 rounded-lg mb-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-red">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <polyline points="14 2 14 8 20 8" />
                      <line x1="16" y1="13" x2="8" y2="13" />
                      <line x1="16" y1="17" x2="8" y2="17" />
                    </svg>
                    <div>
                      <p className="font-medium">{mergedPdf?.name || files[0]?.name}</p>
                      <p className="text-sm text-gray-500">
                        {((mergedPdf?.size || files[0]?.size || 0) / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="btn btn-ghost btn-sm"
                  >
                    Change File
                  </button>
                </div>
              </div>

              {uploadError && (
                <div
                  className={`alert ${uploadError.type === 'duplicate' ? 'alert-warning' : 'alert-error'}`}
                  role="alert"
                  style={{ marginBottom: '1rem' }}
                >
                  <p className="font-medium" style={{ marginBottom: uploadError.existingPaperId ? '0.5rem' : 0 }}>
                    {uploadError.type === 'duplicate' ? 'Duplicate paper detected' : 'Upload failed'}
                  </p>
                  <p className="text-sm" style={{ marginBottom: uploadError.existingPaperId ? '0.75rem' : 0 }}>
                    {uploadError.message}
                  </p>
                  {uploadError.existingPaperId && (
                    <Link
                      to={`/papers/${uploadError.existingPaperId}`}
                      className="btn btn-outline btn-sm"
                    >
                      View Existing Paper
                    </Link>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-3">
                <button type="button" onClick={handleBack} className="btn btn-outline">Back</button>
                <button type="submit" className="btn btn-primary" disabled={uploading}>
                  {uploading ? (
                    <>
                      <div className="spinner" style={{ width: 18, height: 18 }} />
                      Uploading...
                    </>
                  ) : (
                    'Upload Paper'
                  )}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Upload Progress */}
        {step === 3 && (
          <div className="card p-6 text-center">
            <div className="spinner mx-auto mb-4" style={{ width: 48, height: 48, borderWidth: 4 }} />
            <h3 className="text-lg font-heading mb-2">Uploading to Library</h3>
            <p className="text-gray-600 mb-4">Please wait while we process your paper...</p>
            <div className="w-full max-w-md mx-auto">
              <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              <p className="text-sm text-gray-500 mt-2">{uploadProgress}% complete</p>
            </div>
          </div>
        )}
      </div>

      {/* Merge Modal */}
      <Modal
        isOpen={showMergeModal}
        onClose={() => setShowMergeModal(false)}
        title="Merge Files into PDF"
        size="md"
      >
        <div className="space-y-4">
          <p className="text-gray-600">
            {files.length === 1 && files[0].type === 'application/pdf'
              ? 'This PDF will be uploaded as-is.'
              : `${files.length} files will be merged into a single A4 PDF. Images are centered on each page.`}
          </p>
          <ul className="space-y-2 text-sm">
            {files.map((file, i) => (
              <li key={i} className="flex items-center gap-2 p-2 bg-gray-50 rounded">
                <span className="w-6 h-6 rounded bg-ink text-paper flex items-center justify-center text-xs font-bold">{i + 1}</span>
                <span className="flex-1 truncate">{file.name}</span>
                <span className="text-gray-500">{(file.size / 1024 / 1024).toFixed(2)} MB</span>
              </li>
            ))}
          </ul>
          <div className="modal-footer">
            <button onClick={() => setShowMergeModal(false)} className="btn btn-outline" disabled={merging}>
              Cancel
            </button>
            <button onClick={mergeImagesToPdf} className="btn btn-primary" disabled={merging}>
              {merging ? 'Merging...' : 'Merge & Continue'}
            </button>
          </div>
        </div>
      </Modal>
    </main>
  );
}