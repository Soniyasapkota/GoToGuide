import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { MapPin, Upload, FileText, AlertCircle, Clock, CheckCircle, LogOut, File, X, Shield } from 'lucide-react';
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
      if (file.size > 5 * 1024 * 1024) {
        toast.error('File size should not exceed 5MB');
        return;
      }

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

  useEffect(() => {
    if (user?.isGuideVerified) {
      window.location.href = '/guide/dashboard';
    }
  }, [user]);

  const FileUploadBox = ({ type, label, file, required = true }) => (
    <div>
      <label className="block text-sm font-bold text-gray-700 mb-3">
        {label} {required && <span className="text-red-500">*</span>}
      </label>

      {!file ? (
        <label className="block border-3 border-dashed border-gray-300 rounded-2xl p-8 text-center cursor-pointer hover:border-orange-500 hover:bg-orange-50/50 transition-all group">
          <input
            type="file"
            onChange={(e) => handleFileChange(e, type)}
            accept=".jpg,.jpeg,.png,.pdf"
            className="hidden"
          />
          <div className="w-14 h-14 bg-orange-100 rounded-2xl flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform">
            <Upload className="w-7 h-7 text-orange-600" />
          </div>
          <p className="text-sm font-semibold text-gray-700 mb-1">Click to upload or drag and drop</p>
          <p className="text-xs text-gray-500">JPG, PNG or PDF (Max 5MB)</p>
        </label>
      ) : (
        <div className="border-2 border-green-200 bg-green-50 rounded-2xl p-5 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center flex-shrink-0">
              <File className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900">{file.name}</p>
              <p className="text-xs text-gray-500 mt-1">
                {(file.size / 1024).toFixed(2)} KB
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => removeFile(type)}
            className="w-8 h-8 bg-red-100 hover:bg-red-200 rounded-full flex items-center justify-center text-red-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-orange-100">
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxwYXRoIGQ9Ik0zNiAxOGMzLjMxNCAwIDYgMi42ODYgNiA2cy0yLjY4NiA2LTYgNi02LTIuNjg2LTYtNiAyLjY4Ni02IDYtNnoiIHN0cm9rZT0iI2Y5NzMxNiIgc3Ryb2tlLW9wYWNpdHk9Ii4xIi8+PC9nPjwvc3ZnPg==')] opacity-40"></div>

      <header className="relative bg-white/95 backdrop-blur-md shadow-sm border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <MapPin className="w-8 h-8 text-orange-600" />
            <span className="text-2xl font-bold bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent">GoToGuide</span>
          </div>
          <button
            onClick={logout}
            className="flex items-center space-x-2 text-gray-700 hover:text-gray-900 font-medium transition-colors px-4 py-2 rounded-xl hover:bg-gray-100"
          >
            <LogOut className="w-5 h-5" />
            <span>Logout</span>
          </button>
        </div>
      </header>

      <div className="relative max-w-3xl mx-auto px-4 py-12">
        <div className={`bg-gradient-to-r ${statusInfo.color === 'green' ? 'from-green-50 to-emerald-50' : statusInfo.color === 'red' ? 'from-red-50 to-rose-50' : 'from-orange-50 to-amber-50'} border-2 ${statusInfo.color === 'green' ? 'border-green-200' : statusInfo.color === 'red' ? 'border-red-200' : 'border-orange-200'} rounded-3xl p-8 mb-10 shadow-lg`}>
          <div className="flex items-start">
            <div className={`w-16 h-16 ${statusInfo.color === 'green' ? 'bg-green-100' : statusInfo.color === 'red' ? 'bg-red-100' : 'bg-orange-100'} rounded-2xl flex items-center justify-center flex-shrink-0 mr-5`}>
              <StatusIcon className={`w-8 h-8 ${statusInfo.color === 'green' ? 'text-green-600' : statusInfo.color === 'red' ? 'text-red-600' : 'text-orange-600'}`} />
            </div>
            <div className="flex-1 pt-1">
              <h3 className={`text-2xl font-extrabold ${statusInfo.color === 'green' ? 'text-green-900' : statusInfo.color === 'red' ? 'text-red-900' : 'text-orange-900'} mb-2`}>
                {statusInfo.title}
              </h3>
              <p className={`${statusInfo.color === 'green' ? 'text-green-700' : statusInfo.color === 'red' ? 'text-red-700' : 'text-orange-700'} leading-relaxed`}>
                {statusInfo.message}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-3xl shadow-xl p-8 mb-10 border border-gray-100">
          <div className="flex items-center mb-6">
            <Shield className="w-6 h-6 text-orange-600 mr-3" />
            <h4 className="text-xl font-bold text-gray-900">Account Information</h4>
          </div>
          <div className="grid grid-cols-2 gap-6">
            <div>
              <span className="text-sm font-semibold text-gray-500 block mb-1">Name</span>
              <span className="text-base font-bold text-gray-900">{user?.name}</span>
            </div>
            <div>
              <span className="text-sm font-semibold text-gray-500 block mb-1">Email</span>
              <span className="text-base font-bold text-gray-900">{user?.email}</span>
            </div>
            <div>
              <span className="text-sm font-semibold text-gray-500 block mb-1">Role</span>
              <span className="text-base font-bold text-orange-600">Guide</span>
            </div>
            <div>
              <span className="text-sm font-semibold text-gray-500 block mb-1">Email Status</span>
              <span className="inline-flex items-center text-sm font-bold text-green-600">
                <CheckCircle className="w-4 h-4 mr-1" />
                Verified
              </span>
            </div>
          </div>
        </div>

        {!submitted && user?.guideVerificationStatus === 'PENDING' && (
          <div className="bg-white rounded-3xl shadow-xl p-10 border border-gray-100">
            <div className="flex items-center mb-8">
              <div className="w-12 h-12 bg-orange-100 rounded-2xl flex items-center justify-center mr-4">
                <FileText className="w-6 h-6 text-orange-600" />
              </div>
              <h3 className="text-2xl font-extrabold text-gray-900">
                Upload Verification Documents
              </h3>
            </div>

            <form onSubmit={handleSubmit} className="space-y-8">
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
                  className="mt-3 w-full px-4 py-3 border-2 border-gray-200 bg-gray-50 rounded-xl focus:ring-4 focus:ring-orange-100 focus:border-orange-500 focus:bg-white transition-all text-sm"
                />
              </div>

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
                  className="mt-3 w-full px-4 py-3 border-2 border-gray-200 bg-gray-50 rounded-xl focus:ring-4 focus:ring-orange-100 focus:border-orange-500 focus:bg-white transition-all text-sm"
                />
              </div>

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
                  className="mt-3 w-full px-4 py-3 border-2 border-gray-200 bg-gray-50 rounded-xl focus:ring-4 focus:ring-orange-100 focus:border-orange-500 focus:bg-white transition-all text-sm"
                />
              </div>

              <div className="bg-gradient-to-r from-blue-50 to-cyan-50 border-2 border-blue-200 rounded-2xl p-6">
                <div className="flex items-start">
                  <AlertCircle className="w-6 h-6 text-blue-600 mr-4 flex-shrink-0 mt-0.5" />
                  <div className="text-sm text-blue-800">
                    <p className="font-bold mb-3 text-base">Document Guidelines:</p>
                    <ul className="space-y-2">
                      <li className="flex items-start">
                        <span className="w-1.5 h-1.5 bg-blue-600 rounded-full mt-2 mr-2 flex-shrink-0"></span>
                        Upload clear, readable copies of your documents
                      </li>
                      <li className="flex items-start">
                        <span className="w-1.5 h-1.5 bg-blue-600 rounded-full mt-2 mr-2 flex-shrink-0"></span>
                        Accepted formats: JPG, PNG, PDF
                      </li>
                      <li className="flex items-start">
                        <span className="w-1.5 h-1.5 bg-blue-600 rounded-full mt-2 mr-2 flex-shrink-0"></span>
                        Maximum file size: 5MB per document
                      </li>
                      <li className="flex items-start">
                        <span className="w-1.5 h-1.5 bg-blue-600 rounded-full mt-2 mr-2 flex-shrink-0"></span>
                        All documents will be verified by our admin team
                      </li>
                    </ul>
                  </div>
                </div>
              </div>

              {loading && uploadProgress > 0 && (
                <div>
                  <div className="flex justify-between text-sm font-semibold text-gray-700 mb-3">
                    <span>Uploading documents...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden shadow-inner">
                    <div
                      className="bg-gradient-to-r from-orange-600 to-amber-600 h-3 rounded-full transition-all duration-300 shadow-lg"
                      style={{ width: `${uploadProgress}%` }}
                    ></div>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 disabled:from-gray-400 disabled:to-gray-500 text-white py-5 rounded-2xl font-bold text-lg transition-all flex items-center justify-center shadow-lg hover:shadow-xl transform hover:scale-[1.02] disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <div className="w-6 h-6 border-3 border-white border-t-transparent rounded-full animate-spin mr-3"></div>
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="w-6 h-6 mr-3" />
                    Upload Documents
                  </>
                )}
              </button>
            </form>
          </div>
        )}

        {submitted && user?.guideVerificationStatus === 'PENDING' && (
          <div className="bg-white rounded-3xl shadow-xl p-12 text-center border border-gray-100">
            <div className="w-24 h-24 bg-gradient-to-br from-orange-100 to-amber-100 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
              <Clock className="w-12 h-12 text-orange-600" />
            </div>
            <h3 className="text-3xl font-extrabold text-gray-900 mb-4">
              Documents Submitted
            </h3>
            <p className="text-lg text-gray-600 mb-8 leading-relaxed">
              Your documents are being reviewed by our admin team. We'll notify you via email once the review is complete.
            </p>

            {user?.guideDocuments && user.guideDocuments.length > 0 && (
              <div className="bg-gradient-to-br from-gray-50 to-slate-50 rounded-2xl p-6 mb-8 border-2 border-gray-200">
                <p className="text-sm font-bold text-gray-700 mb-4">Uploaded Documents:</p>
                <div className="space-y-3">
                  {user.guideDocuments.map((docStr, index) => {
                    try {
                      const doc = JSON.parse(docStr);
                      return (
                        <div key={index} className="flex items-center justify-between p-3 bg-white rounded-xl">
                          <span className="text-sm font-semibold text-gray-700 capitalize">{doc.type}</span>
                          <a
                            href={doc.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-orange-600 hover:text-orange-700 font-bold text-sm hover:underline"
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

            <div className="bg-gradient-to-r from-orange-50 to-amber-50 rounded-2xl p-5 border-2 border-orange-200">
              <p className="text-sm text-orange-800 font-medium">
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
