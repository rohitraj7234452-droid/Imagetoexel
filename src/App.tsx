/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { Upload, FileSpreadsheet, Image as ImageIcon, Loader2, X, Download, RefreshCw, AlertCircle } from 'lucide-react';
import { extractTableFromImage } from './lib/gemini';
import { downloadExcel } from './lib/excel';

export default function App() {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractedData, setExtractedData] = useState<string[][] | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const processFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please upload a valid image file.');
      return;
    }
    setError(null);
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = (e) => {
      setImagePreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);
    setExtractedData(null);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleExtract = async () => {
    if (!imageFile || !imagePreview) return;
    
    setIsExtracting(true);
    setError(null);
    
    try {
      // Extract base64 data (remove the data:image/jpeg;base64, part)
      const base64Data = imagePreview.split(',')[1];
      const mimeType = imageFile.type;
      
      const data = await extractTableFromImage(base64Data, mimeType);
      setExtractedData(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'An error occurred while extracting data.');
    } finally {
      setIsExtracting(false);
    }
  };

  const handleDownload = () => {
    if (extractedData) {
      downloadExcel(extractedData, 'extracted_data.xlsx');
    }
  };

  const handleReset = () => {
    setImageFile(null);
    setImagePreview(null);
    setExtractedData(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans selection:bg-blue-200">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-blue-600 p-2 rounded-lg">
              <FileSpreadsheet className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-semibold tracking-tight text-gray-900">Img2Excel AI</h1>
          </div>
          <div className="text-sm text-gray-500 font-medium hidden sm:block">
            Powered by Gemini 3 Flash (Fast Mode)
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="space-y-8">
          
          {/* Header Section */}
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
              Convert Images to Excel
            </h2>
            <p className="mt-4 text-lg text-gray-600">
              Upload an image of a table, receipt, or document. Our AI will extract the data quickly and convert it into a clean Excel spreadsheet.
            </p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3 text-red-800 max-w-2xl mx-auto">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <p className="text-sm font-medium">{error}</p>
            </div>
          )}

          {!imagePreview ? (
            /* Upload State */
            <div 
              className="max-w-2xl mx-auto border-2 border-dashed border-gray-300 rounded-2xl bg-white p-12 text-center hover:bg-gray-50 hover:border-blue-400 transition-colors cursor-pointer group"
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                accept="image/*" 
                className="hidden" 
              />
              <div className="bg-blue-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                <Upload className="w-8 h-8 text-blue-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-1">Click to upload or drag and drop</h3>
              <p className="text-sm text-gray-500">PNG, JPG, WEBP up to 10MB</p>
            </div>
          ) : (
            /* Preview & Action State */
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
              
              {/* Image Preview Panel */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden flex flex-col">
                <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                  <div className="flex items-center gap-2 text-sm font-medium text-gray-700">
                    <ImageIcon className="w-4 h-4" />
                    Original Image
                  </div>
                  <button 
                    onClick={handleReset}
                    className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-md transition-colors"
                    title="Remove image"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="p-4 bg-gray-100 flex-1 flex items-center justify-center min-h-[300px]">
                  <img 
                    src={imagePreview} 
                    alt="Uploaded preview" 
                    className="max-w-full max-h-[500px] object-contain rounded shadow-sm"
                  />
                </div>
              </div>

              {/* Extraction Panel */}
              <div className="flex flex-col gap-4">
                {!extractedData ? (
                  <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 text-center flex flex-col items-center justify-center min-h-[350px]">
                    {isExtracting ? (
                      <>
                        <div className="relative">
                          <div className="absolute inset-0 bg-blue-100 rounded-full animate-ping opacity-75"></div>
                          <div className="relative bg-blue-600 p-4 rounded-full">
                            <Loader2 className="w-8 h-8 text-white animate-spin" />
                          </div>
                        </div>
                        <h3 className="mt-6 text-lg font-semibold text-gray-900">Analyzing Image</h3>
                        <p className="mt-2 text-sm text-gray-500 max-w-xs mx-auto">
                          Gemini 3 Flash is extracting tabular data and formatting it for Excel...
                        </p>
                      </>
                    ) : (
                      <>
                        <div className="bg-blue-50 p-4 rounded-full mb-6">
                          <FileSpreadsheet className="w-10 h-10 text-blue-600" />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">Ready to Extract</h3>
                        <p className="text-sm text-gray-500 mb-8 max-w-xs mx-auto">
                          We will process this image and convert any tables or structured data into a spreadsheet.
                        </p>
                        <button
                          onClick={handleExtract}
                          className="w-full sm:w-auto px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl shadow-sm hover:shadow transition-all flex items-center justify-center gap-2"
                        >
                          <RefreshCw className="w-4 h-4" />
                          Extract Data to Excel
                        </button>
                      </>
                    )}
                  </div>
                ) : (
                  <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden flex flex-col h-full">
                    <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                      <div className="flex items-center gap-2 text-sm font-medium text-gray-700">
                        <FileSpreadsheet className="w-4 h-4 text-green-600" />
                        Extracted Data
                      </div>
                      <div className="text-xs font-medium px-2 py-1 bg-green-100 text-green-700 rounded-full">
                        Success
                      </div>
                    </div>
                    
                    {/* Table Preview */}
                    <div className="flex-1 overflow-auto p-0 border-b border-gray-100 max-h-[400px]">
                      <table className="w-full text-sm text-left text-gray-500">
                        <thead className="text-xs text-gray-700 uppercase bg-gray-50 sticky top-0 shadow-sm">
                          <tr>
                            {extractedData[0]?.map((header, i) => (
                              <th key={i} className="px-4 py-3 font-semibold whitespace-nowrap border-b border-gray-200">
                                {header}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {extractedData.slice(1).map((row, rowIndex) => (
                            <tr key={rowIndex} className="bg-white border-b border-gray-100 hover:bg-gray-50">
                              {row.map((cell, cellIndex) => (
                                <td key={cellIndex} className="px-4 py-2 whitespace-nowrap">
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {extractedData.length === 0 && (
                        <div className="p-8 text-center text-gray-500">No data found.</div>
                      )}
                    </div>
                    
                    <div className="p-4 bg-gray-50/50 flex items-center justify-between gap-4">
                      <button
                        onClick={handleReset}
                        className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
                      >
                        Start Over
                      </button>
                      <button
                        onClick={handleDownload}
                        className="px-6 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg shadow-sm hover:shadow transition-all flex items-center gap-2"
                      >
                        <Download className="w-4 h-4" />
                        Download .xlsx
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
