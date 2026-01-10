import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { MapPin, Upload, FileText, AlertCircle, Clock, CheckCircle, LogOut, File, X } from 'lucide-react';
import axios from '../config/axiosConfig';
import toast from 'react-hot-toast';

const PendingVerification = () => {
  const { user, logout, refetchUser } = useAuth();
  const [documents, setDocuments] = useState({
    licenseNumber: '',
    certificateDetails: '',
    idNumber: ''
  });
  const [files, setFiles] = useState({
    license: null,
    certificate: null,
    idProof: null
  });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  useEffect(() => {
    // Check if documents already submitted
    if (user?.guideDocuments && user.guideDocuments.length > 0) {
      setSubmitted(true);
    }
  }, [user]);

  const handleChange = (e) => {
    setDocuments({ ...documents, [e.target.name]: e.target.value });
  };

  const handleFileChange = (e, type) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file size (5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast.error('File size should not exceed 5MB');
        return;
      }

      // Validate file type
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
      if (!allowedTypes.includes(file.type)) {
        toast.error('Only JPG, PNG, and PDF files are allowed');
        return;
      }

      setFiles({ ...files, [type]: file });
    }
  };

  const removeFile = (type) => {
    setFiles({ ...files, [type]: null });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!files.license || !files.certificate || !files.idProof) {
      toast.error('Please upload all required documents');
      return;
    }

    setLoading(true);
    setUploadProgress(0);

    try {
      const formData = new FormData();
      formData.append('license', files.license);
      formData.append('certificate', files.certificate);
      formData.append('idProof', files.idProof);
      formData.append('licenseNumber', documents.licenseNumber);
      formData.append('certificateDetails', documents.certificateDetails);
      formData.append('idNumber', documents.idNumber);

      const response = await axios.put('/api/users/guide-documents', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setUploadProgress(percentCompleted);
        }
      });

      toast.success('Documents uploaded successfully!');
      setSubmitted(true);
      await refetchUser();
    } catch (error) {
      console.error('Document submission error:', error);
      toast.error(error.response?.data?.message || 'Failed to upload documents');
    } finally {
      setLoading(false);
      setUploadProgress(0);
    }
  };

  const getStatusInfo = () => {
    if (!user) return null;

    const status = user.guideVerificationStatus;
    
    if (status === 'APPROVED') {
      return {
        icon: CheckCircle,
        color: 'green',
        title: 'Account Approved!',
        message: 'Your guide account has been approved. Redirecting to dashboard...'
      };
    } else if (status === 'REJECTED') {
      return {
        icon: AlertCircle,
        color: 'red',
        title: 'Account Rejected',
        message: 'Your guide application was not approved. Please contact support for more information.'
      };
    } else {
      return {
        icon: Clock,
        color: 'orange',
        title: 'Verification Pending',
        message: submitted 
          ? 'Your documents have been submitted and are under review by our admin team.'
          : 'Please upload your documents to begin the verification process.'
      };
    }
  };

  const statusInfo = getStatusInfo();
  const StatusIcon = statusInfo?.icon;

  // Redirect to dashboard if approved
  useEffect(() => {
    if (user?.isGuideVerified) {
      window.location.href = '/guide/dashboard';
    }
  }, [user]);

  const FileUploadBox = ({ type, label, file, required = true }) => (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-2">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      
      {!file ? (
        <label className="block border-2 border-dashed border-gray-300 rounded-xl p-6 text-center cursor-pointer hover:border-orange-500 transition-colors">
          <input
            type="file"
            onChange={(e) => handleFileChange(e, type)}
            accept=".jpg,.jpeg,.png,.pdf"
            className="hidden"
          />
          <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
          <p className="text-sm text-gray-600">Click to upload or drag and drop</p>
          <p className="text-xs text-gray-500 mt-1">JPG, PNG or PDF (Max 5MB)</p>
        </label>
      ) : (
        <div className="border border-gray-300 rounded-xl p-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <File className="w-8 h-8 text-orange-600" />
            <div>
              <p className="text-sm font-medium text-gray-900">{file.name}</p>
              <p className="text-xs text-gray-500">
                {(file.size / 1024).toFixed(2)} KB
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => removeFile(type)}
            className="text-red-600 hover:text-red-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-orange-100">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <MapPin className="w-8 h-8 text-orange-600" />
            <span className="text-2xl font-bold text-gray-900">GoToGuide</span>
          </div>
          <button
            onClick={logout}
            className="flex items-center space-x-2 text-gray-600 hover:text-gray-900"
          >
            <LogOut className="w-5 h-5" />
            <span>Logout</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-2xl mx-auto px-4 py-12">
        {/* Status Card */}
        <div className={`bg-${statusInfo.color}-50 border border-${statusInfo.color}-200 rounded-2xl p-6 mb-8`}>
          <div className="flex items-start">
            <div className={`w-12 h-12 bg-${statusInfo.color}-100 rounded-full flex items-center justify-center flex-shrink-0 mr-4`}>
              <StatusIcon className={`w-6 h-6 text-${statusInfo.color}-600`} />
            </div>
            <div className="flex-1">
              <h3 className={`text-lg font-semibold text-${statusInfo.color}-900 mb-1`}>
                {statusInfo.title}
              </h3>
              <p className={`text-${statusInfo.color}-700`}>
                {statusInfo.message}
              </p>
            </div>
          </div>
        </div>

        {/* User Info */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-8">
          <h4 className="text-lg font-semibold text-gray-900 mb-4">Account Information</h4>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-600">Name:</span>
              <span className="font-medium text-gray-900">{user?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Email:</span>
              <span className="font-medium text-gray-900">{user?.email}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Role:</span>
              <span className="font-medium text-orange-600">Guide</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Email Verified:</span>
              <span className="font-medium text-green-600">Yes</span>
            </div>
          </div>
        </div>

        {/* Document Submission Form */}
        {!submitted && user?.guideVerificationStatus === 'PENDING' && (
          <div className="bg-white rounded-2xl shadow-lg p-8">
            <div className="flex items-center mb-6">
              <FileText className="w-6 h-6 text-orange-600 mr-3" />
              <h3 className="text-xl font-semibold text-gray-900">
                Upload Verification Documents
              </h3>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* License Upload */}
              <div>
                <FileUploadBox
                  type="license"
                  label="Guide License Document"
                  file={files.license}
                />
                <input
                  type="text"
                  name="licenseNumber"
                  value={documents.licenseNumber}
                  onChange={handleChange}
                  placeholder="License Number (optional)"
                  className="mt-2 w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent text-sm"
                />
              </div>

              {/* Certificate Upload */}
              <div>
                <FileUploadBox
                  type="certificate"
                  label="Professional Certificate"
                  file={files.certificate}
                />
                <textarea
                  name="certificateDetails"
                  value={documents.certificateDetails}
                  onChange={handleChange}
                  rows="2"
                  placeholder="Certificate details (issuing authority, certificate number, date)"
                  className="mt-2 w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent text-sm"
                />
              </div>

              {/* ID Proof Upload */}
              <div>
                <FileUploadBox
                  type="idProof"
                  label="Government ID Proof"
                  file={files.idProof}
                />
                <input
                  type="text"
                  name="idNumber"
                  value={documents.idNumber}
                  onChange={handleChange}
                  placeholder="ID Number (optional)"
                  className="mt-2 w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent text-sm"
                />
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                <div className="flex items-start">
                  <AlertCircle className="w-5 h-5 text-blue-600 mr-3 flex-shrink-0 mt-0.5" />
                  <div className="text-sm text-blue-800">
                    <p className="font-semibold mb-1">Document Guidelines:</p>
                    <ul className="list-disc list-inside space-y-1">
                      <li>Upload clear, readable copies of your documents</li>
                      <li>Accepted formats: JPG, PNG, PDF</li>
                      <li>Maximum file size: 5MB per document</li>
                      <li>All documents will be verified by our admin team</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Upload Progress */}
              {loading && uploadProgress > 0 && (
                <div>
                  <div className="flex justify-between text-sm text-gray-600 mb-2">
                    <span>Uploading documents...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-orange-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    ></div>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-orange-600 hover:bg-orange-700 disabled:bg-gray-400 text-white py-4 rounded-xl font-semibold transition-colors flex items-center justify-center"
              >
                {loading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="w-5 h-5 mr-2" />
                    Upload Documents
                  </>
                )}
              </button>
            </form>
          </div>
        )}

        {/* Submitted Message */}
        {submitted && user?.guideVerificationStatus === 'PENDING' && (
          <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
            <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Clock className="w-8 h-8 text-orange-600" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              Documents Submitted
            </h3>
            <p className="text-gray-600 mb-6">
              Your documents are being reviewed by our admin team. We'll notify you via email once the review is complete.
            </p>
            
            {/* Show uploaded documents */}
            {user?.guideDocuments && user.guideDocuments.length > 0 && (
              <div className="bg-gray-50 rounded-xl p-4 mb-6">
                <p className="text-sm font-semibold text-gray-700 mb-3">Uploaded Documents:</p>
                <div className="space-y-2">
                  {user.guideDocuments.map((docStr, index) => {
                    try {
                      const doc = JSON.parse(docStr);
                      return (
                        <div key={index} className="flex items-center justify-between text-sm">
                          <span className="text-gray-600 capitalize">{doc.type}:</span>
                          <a 
                            href={doc.url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-orange-600 hover:text-orange-700 font-medium"
                          >
                            View Document →
                          </a>
                        </div>
                      );
                    } catch {
                      return null;
                    }
                  })}
                </div>
              </div>
            )}
            
            <div className="bg-gray-50 rounded-xl p-4">
              <p className="text-sm text-gray-600">
                This usually takes 1-3 business days. Thank you for your patience!
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PendingVerification;