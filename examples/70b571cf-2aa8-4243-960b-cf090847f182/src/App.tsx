import React, { useState, useRef, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Upload, Image as ImageIcon, Download, Settings, History, AlertCircle, X, Camera } from 'lucide-react';

const CLOUDINARY_UPLOAD_URL = 'https://api.cloudinary.com/v1_1/demo/image/upload';
const CLOUDINARY_UPLOAD_PRESET = 'unsigned';

const ERROR_CORRECTION_LEVELS = [
  { value: 'L', label: '低（7%）' },
  { value: 'M', label: '中（15%）' },
  { value: 'Q', label: '高（25%）' },
  { value: 'H', label: '最高（30%）' },
];

const QR_SIZES = [
  { value: 128, label: '小' },
  { value: 256, label: '中' },
  { value: 512, label: '大' },
];

interface HistoryItem {
  id: string;
  imageUrl: string;
  timestamp: number;
}

function App() {
  const [imageUrl, setImageUrl] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [qrSize, setQrSize] = useState(256);
  const [errorLevel, setErrorLevel] = useState<'L' | 'M' | 'Q' | 'H'>('H');
  const [error, setError] = useState<string>('');
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    const savedHistory = localStorage.getItem('qrHistory');
    if (savedHistory) {
      setHistory(JSON.parse(savedHistory));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('qrHistory', JSON.stringify(history));
  }, [history]);

  const validateFile = (file: File): boolean => {
    const MAX_SIZE = 5 * 1024 * 1024;
    const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('只支持 JPG、PNG、GIF 和 WebP 格式的图片');
      return false;
    }

    if (file.size > MAX_SIZE) {
      setError('图片大小不能超过 5MB');
      return false;
    }

    return true;
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setError('');
    
    if (!validateFile(file)) {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      setPreviewUrl(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const file = e.dataTransfer.files[0];
    if (!file) return;

    setError('');
    
    if (!validateFile(file)) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      setPreviewUrl(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleUpload = async () => {
    if (!previewUrl) return;

    setIsLoading(true);
    setUploadProgress(0);
    setError('');

    try {
      // Convert base64 to blob
      const response = await fetch(previewUrl);
      const blob = await response.blob();
      
      // Create form data
      const formData = new FormData();
      formData.append('file', blob);
      formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
      formData.append('api_key', ''); // Using unsigned upload

      // Upload to Cloudinary with timeout
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 30000); // 30 seconds timeout

      try {
        const uploadResponse = await fetch(CLOUDINARY_UPLOAD_URL, {
          method: 'POST',
          body: formData,
          signal: controller.signal
        });

        clearTimeout(timeout);

        if (!uploadResponse.ok) {
          const errorData = await uploadResponse.json().catch(() => ({}));
          throw new Error(errorData.error?.message || `上传失败: ${uploadResponse.statusText}`);
        }

        const data = await uploadResponse.json();
        
        if (!data.secure_url) {
          throw new Error('上传响应中没有找到图片 URL');
        }

        setImageUrl(data.secure_url);
        
        const newHistoryItem: HistoryItem = {
          id: Date.now().toString(),
          imageUrl: data.secure_url,
          timestamp: Date.now(),
        };
        
        setHistory(prev => [newHistoryItem, ...prev.slice(0, 9)]);
      } catch (err) {
        if (err.name === 'AbortError') {
          throw new Error('上传超时，请重试');
        }
        throw err;
      }

    } catch (error) {
      console.error('Error uploading image:', error);
      setError(error instanceof Error ? error.message : '图片上传失败，请重试');
    } finally {
      setIsLoading(false);
      setUploadProgress(0);
    }
  };

  const handleDownloadQR = () => {
    const svg = document.querySelector('svg');
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx?.drawImage(img, 0, 0);
      const pngFile = canvas.toDataURL('image/png');
      
      const downloadLink = document.createElement('a');
      downloadLink.download = '二维码.png';
      downloadLink.href = pngFile;
      downloadLink.click();
    };

    img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
  };

  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem('qrHistory');
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-indigo-50 p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        <div className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-xl p-6 md:p-8">
          <div className="flex items-center justify-center mb-8">
            <Camera className="w-10 h-10 text-indigo-500 mr-3" />
            <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-indigo-500 to-purple-500 bg-clip-text text-transparent">
              图片二维码生成器
            </h1>
          </div>

          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 rounded-xl p-4 flex items-center text-red-700 animate-fade-in">
              <AlertCircle size={20} className="mr-2 flex-shrink-0" />
              <span>{error}</span>
              <button
                onClick={() => setError('')}
                className="ml-auto text-red-500 hover:text-red-700 transition-colors"
              >
                <X size={20} />
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-6">
              <div
                className={`border-3 border-dashed rounded-xl p-8 transition-all duration-300 ${
                  isDragging
                    ? 'border-indigo-400 bg-indigo-50'
                    : 'border-gray-300 hover:border-indigo-300 hover:bg-gray-50'
                }`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileSelect}
                  accept="image/jpeg,image/png,image/gif,image/webp"
                  className="hidden"
                />
                
                {previewUrl ? (
                  <div className="space-y-4">
                    <div className="relative group">
                      <img
                        src={previewUrl}
                        alt="预览图"
                        className="w-full h-56 object-cover rounded-lg shadow-md transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-lg flex items-center justify-center">
                        <button
                          onClick={() => {
                            setPreviewUrl('');
                            if (fileInputRef.current) {
                              fileInputRef.current.value = '';
                            }
                          }}
                          className="bg-white/90 text-gray-800 px-4 py-2 rounded-lg hover:bg-white transition-colors"
                        >
                          重新选择
                        </button>
                      </div>
                    </div>
                    <button
                      onClick={handleUpload}
                      disabled={isLoading}
                      className="w-full py-3 px-4 bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-lg hover:from-indigo-600 hover:to-purple-600 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center space-x-2"
                    >
                      <Upload size={20} />
                      <span>{isLoading ? '上传中...' : '开始上传'}</span>
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full py-12 flex flex-col items-center justify-center space-y-3 text-gray-500 hover:text-indigo-500 transition-colors"
                  >
                    <Upload size={48} className="animate-bounce" />
                    <span className="text-lg font-medium">点击或拖拽图片到此处</span>
                    <span className="text-sm text-gray-400">
                      支持 JPG、PNG、GIF、WebP 格式，最大 5MB
                    </span>
                  </button>
                )}
              </div>

              {isLoading && uploadProgress > 0 && (
                <div className="relative pt-1">
                  <div className="flex mb-2 items-center justify-between">
                    <div>
                      <span className="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-indigo-600 bg-indigo-200">
                        上传进度
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-semibold inline-block text-indigo-600">
                        {uploadProgress}%
                      </span>
                    </div>
                  </div>
                  <div className="overflow-hidden h-2 mb-4 text-xs flex rounded-full bg-indigo-100">
                    <div
                      style={{ width: `${uploadProgress}%` }}
                      className="shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-300"
                    ></div>
                  </div>
                </div>
              )}

              <div className="bg-white rounded-xl p-6 shadow-lg space-y-4 border border-gray-100">
                <h3 className="text-lg font-semibold flex items-center text-gray-800">
                  <Settings size={20} className="mr-2 text-indigo-500" />
                  二维码设置
                </h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      二维码尺寸
                    </label>
                    <select
                      value={qrSize}
                      onChange={(e) => setQrSize(Number(e.target.value))}
                      className="w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50 transition-colors"
                    >
                      {QR_SIZES.map((size) => (
                        <option key={size.value} value={size.value}>
                          {size.label} ({size.value}x{size.value})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      纠错级别
                    </label>
                    <select
                      value={errorLevel}
                      onChange={(e) => setErrorLevel(e.target.value as 'L' | 'M' | 'Q' | 'H')}
                      className="w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50 transition-colors"
                    >
                      {ERROR_CORRECTION_LEVELS.map((level) => (
                        <option key={level.value} value={level.value}>
                          {level.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              {imageUrl && (
                <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-100 space-y-4">
                  <h3 className="text-lg font-semibold mb-4 text-gray-800">二维码预览</h3>
                  <div className="flex justify-center bg-gradient-to-br from-indigo-50 to-purple-50 p-6 rounded-xl">
                    <div className="transform hover:scale-105 transition-transform duration-300">
                      <QRCodeSVG
                        value={imageUrl}
                        size={qrSize}
                        level={errorLevel}
                        includeMargin={true}
                      />
                    </div>
                  </div>
                  <button
                    onClick={handleDownloadQR}
                    className="w-full py-3 px-4 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-lg hover:from-emerald-600 hover:to-teal-600 transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center space-x-2"
                  >
                    <Download size={20} />
                    <span>下载二维码</span>
                  </button>
                </div>
              )}

              <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-100">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold flex items-center text-gray-800">
                    <History size={20} className="mr-2 text-indigo-500" />
                    历史记录
                  </h3>
                  {history.length > 0 && (
                    <button
                      onClick={clearHistory}
                      className="text-sm text-red-500 hover:text-red-600 transition-colors"
                    >
                      清除记录
                    </button>
                  )}
                </div>
                
                {history.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <ImageIcon size={48} className="mx-auto mb-3 text-gray-400" />
                    <p>暂无历史记录</p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[400px] overflow-y-auto custom-scrollbar">
                    {history.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center space-x-3 p-2 hover:bg-gray-50 rounded-lg cursor-pointer transition-colors"
                        onClick={() => setImageUrl(item.imageUrl)}
                      >
                        <img
                          src={item.imageUrl}
                          alt="历史记录"
                          className="w-16 h-16 object-cover rounded-lg shadow-sm"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-gray-900 font-medium">
                            {formatDate(item.timestamp)}
                          </p>
                          <p className="text-xs text-gray-500 truncate">
                            {item.imageUrl}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;