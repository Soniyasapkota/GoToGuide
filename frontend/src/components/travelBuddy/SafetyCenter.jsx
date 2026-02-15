import { useState } from 'react';
import { Shield, AlertTriangle, Info } from 'lucide-react';
import Layout from '../layout/Layout';

const SafetyCenter = () => {
  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-50 py-8">
        <div className="max-w-4xl mx-auto px-4">
          <div className="bg-white rounded-2xl shadow-xl p-8">
            <div className="flex items-center space-x-3 mb-8">
              <Shield className="w-8 h-8 text-orange-600" />
              <h1 className="text-3xl font-bold text-gray-900">Safety Center</h1>
            </div>

            {/* Safety Tips */}
            <div className="space-y-6">
              <div className="bg-blue-50 border-l-4 border-blue-600 p-6 rounded-lg">
                <div className="flex items-start space-x-3">
                  <Info className="w-6 h-6 text-blue-600 mt-1 flex-shrink-0" />
                  <div>
                    <h3 className="font-bold text-blue-900 mb-2">Meeting Travel Buddies</h3>
                    <ul className="text-sm text-blue-800 space-y-2">
                      <li>• Always meet in public places first</li>
                      <li>• Share your itinerary with trusted friends/family</li>
                      <li>• Trust your instincts - if something feels off, it probably is</li>
                      <li>• Video call before meeting in person</li>
                    </ul>
                  </div>
                </div>
              </div>

              <div className="bg-yellow-50 border-l-4 border-yellow-600 p-6 rounded-lg">
                <div className="flex items-start space-x-3">
                  <AlertTriangle className="w-6 h-6 text-yellow-600 mt-1 flex-shrink-0" />
                  <div>
                    <h3 className="font-bold text-yellow-900 mb-2">Financial Safety</h3>
                    <ul className="text-sm text-yellow-800 space-y-2">
                      <li>• Never send money to someone you haven't met</li>
                      <li>• Use secure payment methods for shared expenses</li>
                      <li>• Get everything in writing</li>
                      <li>• Be wary of too-good-to-be-true deals</li>
                    </ul>
                  </div>
                </div>
              </div>

              <div className="bg-red-50 border-l-4 border-red-600 p-6 rounded-lg">
                <div className="flex items-start space-x-3">
                  <Shield className="w-6 h-6 text-red-600 mt-1 flex-shrink-0" />
                  <div>
                    <h3 className="font-bold text-red-900 mb-2">Report Suspicious Activity</h3>
                    <p className="text-sm text-red-800 mb-3">
                      If you encounter suspicious behavior, harassment, or safety concerns, report it immediately.
                    </p>
                    <button className="bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded-lg font-semibold text-sm">
                      Report Issue
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default SafetyCenter;