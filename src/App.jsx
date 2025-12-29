import React, { useState, useMemo, useEffect } from 'react';
import { 
  Search, Plus, Trash2, Mail, FileText, ExternalLink, 
  Check, Copy, Download, Briefcase, PlusCircle, X, Save,
  FileUp, Loader2, AlertCircle, Link as LinkIcon
} from 'lucide-react';

// 외부 PDF 라이브러리 로드 (pdf-lib)
const PDF_LIB_URL = "https://unpkg.com/pdf-lib/dist/pdf-lib.min.js";

export default function App() {
  const [portfolios, setPortfolios] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);
  const [viewMode, setViewMode] = useState('search'); // 'search' | 'preview' | 'add'
  const [isLibraryLoaded, setIsLibraryLoaded] = useState(false);
  const [isMerging, setIsMerging] = useState(false);
  const [copyStatus, setCopyStatus] = useState(false);

  // Form State
  const [newItem, setNewItem] = useState({
    title: "",
    category: "AI",
    description: "",
    link: "", // 링크 필드
    tags: [],
    sellingPoints: [],
    file: null 
  });
  const [currentTag, setCurrentTag] = useState("");
  const [currentPoint, setCurrentPoint] = useState("");

  // Load PDF-Lib script
  useEffect(() => {
    const script = document.createElement('script');
    script.src = PDF_LIB_URL;
    script.async = true;
    script.onload = () => setIsLibraryLoaded(true);
    document.body.appendChild(script);
    return () => document.body.removeChild(script);
  }, []);

  // Filter logic
  const filteredItems = useMemo(() => {
    return portfolios.filter(item => 
      item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase())) ||
      item.category.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [searchTerm, portfolios]);

  const selectedItems = useMemo(() => {
    return portfolios.filter(item => selectedIds.includes(item.id));
  }, [selectedIds, portfolios]);

  // 링크 텍스트 정리 로직
  const aggregatedLinksText = useMemo(() => {
    return selectedItems
      .filter(item => item.link)
      .map(item => `${item.title} - ${item.link}`)
      .join('\n');
  }, [selectedItems]);

  const toggleSelection = (id) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file && file.type === "application/pdf") {
      setNewItem({ ...newItem, file });
    } else {
      alert("PDF 파일만 업로드 가능합니다.");
    }
  };

  const handleAddPortfolio = (e) => {
    e.preventDefault();
    if (!newItem.title || !newItem.file) {
      alert("제목과 PDF 파일은 필수입니다.");
      return;
    }

    const portfolioToAdd = {
      ...newItem,
      id: Date.now(),
      createdAt: new Date().toLocaleDateString()
    };

    setPortfolios([portfolioToAdd, ...portfolios]);
    setNewItem({
      title: "",
      category: "AI",
      description: "",
      link: "",
      tags: [],
      sellingPoints: [],
      file: null
    });
    setViewMode('search');
  };

  const copyLinksToClipboard = () => {
    if (!aggregatedLinksText) return;
    const textArea = document.createElement("textarea");
    textArea.value = aggregatedLinksText;
    document.body.appendChild(textArea);
    textArea.select();
    document.execCommand('copy');
    document.body.removeChild(textArea);
    
    setCopyStatus(true);
    setTimeout(() => setCopyStatus(false), 2000);
  };

  const mergeAndDownloadPDFs = async () => {
    if (!isLibraryLoaded) return;
    if (selectedItems.length === 0) return;

    setIsMerging(true);
    try {
      const { PDFDocument } = window.PDFLib;
      const mergedPdf = await PDFDocument.create();

      for (const item of selectedItems) {
        const fileArrayBuffer = await item.file.arrayBuffer();
        const pdf = await PDFDocument.load(fileArrayBuffer);
        const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
        copiedPages.forEach((page) => mergedPdf.addPage(page));
      }

      const pdfBytes = await mergedPdf.save();
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = url;
      link.download = `merged_portfolio_${Date.now()}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("PDF Merge Error:", error);
      alert("PDF 병합 중 오류가 발생했습니다.");
    } finally {
      setIsMerging(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 p-4 sticky top-0 z-10 shadow-sm">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setViewMode('search')}>
            <div className="bg-blue-600 p-2 rounded-lg shadow-blue-200 shadow-lg">
              <Briefcase className="text-white" size={20} />
            </div>
            <h1 className="text-xl font-bold text-slate-800 tracking-tight">PDF Packager</h1>
          </div>
          
          <div className="flex items-center gap-2 bg-slate-100 rounded-full px-4 py-2 w-full md:w-80 border border-slate-200 focus-within:ring-2 focus-within:ring-blue-500 transition-all">
            <Search className="text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="검색 (예: AI, 제안서)..." 
              className="bg-transparent border-none focus:outline-none text-sm w-full"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="flex gap-2">
            <button 
              onClick={() => setViewMode('search')}
              className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${viewMode === 'search' ? 'bg-blue-600 text-white shadow-md' : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'}`}
            >
              Search
            </button>
            <button 
              onClick={() => setViewMode('add')}
              className={`px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all ${viewMode === 'add' ? 'bg-indigo-600 text-white shadow-md' : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'}`}
            >
              <PlusCircle size={16} />
              Add PDF
            </button>
            <button 
              onClick={() => setViewMode('preview')}
              disabled={selectedIds.length === 0}
              className={`px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all ${selectedIds.length === 0 ? 'opacity-50 cursor-not-allowed bg-slate-200 text-slate-400' : (viewMode === 'preview' ? 'bg-blue-600 text-white shadow-md' : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200')}`}
            >
              <FileText size={16} />
              Review ({selectedIds.length})
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl mx-auto w-full p-4 md:p-6">
        {viewMode === 'search' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in duration-300">
            {filteredItems.map(item => (
              <div 
                key={item.id} 
                className={`bg-white rounded-xl border-2 transition-all overflow-hidden flex flex-col ${selectedIds.includes(item.id) ? 'border-blue-500 ring-4 ring-blue-50 shadow-lg' : 'border-slate-100 hover:border-slate-300 shadow-sm'}`}
              >
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex justify-between items-start mb-3">
                    <span className="bg-slate-100 text-slate-600 text-[10px] px-2 py-1 rounded-md font-bold uppercase tracking-wider">
                      {item.category}
                    </span>
                    <button 
                      onClick={() => toggleSelection(item.id)}
                      className={`p-2 rounded-full transition-colors ${selectedIds.includes(item.id) ? 'bg-blue-100 text-blue-600' : 'bg-slate-50 text-slate-400 hover:bg-slate-200'}`}
                    >
                      {selectedIds.includes(item.id) ? <Check size={18} /> : <Plus size={18} />}
                    </button>
                  </div>
                  <h3 className="text-lg font-bold text-slate-800 mb-2 leading-tight">{item.title}</h3>
                  <p className="text-slate-500 text-sm mb-4 line-clamp-2">{item.description}</p>
                  
                  {item.link && (
                    <div className="flex items-center gap-1.5 text-[11px] text-blue-600 font-medium mb-3">
                      <LinkIcon size={12} />
                      <span className="truncate max-w-[200px]">{item.link}</span>
                    </div>
                  )}

                  <div className="flex items-center gap-2 text-[10px] text-slate-400 font-medium mb-4">
                    <FileText size={12} />
                    <span>{item.file.name}</span>
                    <span className="mx-1">•</span>
                    <span>{(item.file.size / 1024 / 1024).toFixed(2)} MB</span>
                  </div>

                  <div className="flex flex-wrap gap-1 mb-4">
                    {item.tags.map(tag => (
                      <span key={tag} className="text-[10px] bg-blue-50 text-blue-500 px-1.5 py-0.5 rounded border border-blue-100">#{tag}</span>
                    ))}
                  </div>

                  <div className="mt-auto pt-4 border-t border-slate-50">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Key Selling Points</p>
                    <ul className="space-y-1">
                      {item.sellingPoints.slice(0, 2).map((point, idx) => (
                        <li key={idx} className="text-[11px] text-slate-600 flex gap-2">
                          <span className="text-blue-500 font-bold">•</span>
                          {point}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ))}
            {filteredItems.length === 0 && (
              <div className="col-span-full py-20 text-center border-2 border-dashed border-slate-200 rounded-3xl">
                <FileUp size={48} className="mx-auto text-slate-300 mb-4" />
                <p className="text-slate-500 font-medium text-lg">등록된 포트폴리오가 없습니다.</p>
                <button 
                  onClick={() => setViewMode('add')}
                  className="mt-4 text-blue-600 font-bold hover:underline"
                >
                  새로운 PDF 등록하기
                </button>
              </div>
            )}
          </div>
        )}

        {viewMode === 'add' && (
          <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="bg-indigo-600 p-8 text-white">
              <h2 className="text-2xl font-bold flex items-center gap-3">
                <PlusCircle size={28} />
                포트폴리오 PDF 등록
              </h2>
              <p className="text-indigo-100 text-sm mt-2 opacity-80">레퍼런스 PDF 파일과 관련 링크를 함께 저장하세요.</p>
            </div>
            
            <form className="p-8 space-y-6" onSubmit={handleAddPortfolio}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">프로젝트 제목 *</label>
                  <input 
                    required
                    type="text" 
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    placeholder="예: 현대자동차 AI 챗봇 구축 사례"
                    value={newItem.title}
                    onChange={(e) => setNewItem({...newItem, title: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">카테고리</label>
                  <select 
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    value={newItem.category}
                    onChange={(e) => setNewItem({...newItem, category: e.target.value})}
                  >
                    <option>AI</option>
                    <option>Web/App</option>
                    <option>Data Analysis</option>
                    <option>Cloud/Infra</option>
                    <option>Design</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">PDF 파일 업로드 *</label>
                  <div className="relative group">
                    <input 
                      type="file" 
                      accept="application/pdf"
                      className="hidden" 
                      id="pdf-upload"
                      onChange={handleFileChange}
                    />
                    <label 
                      htmlFor="pdf-upload"
                      className={`flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-6 cursor-pointer transition-all ${newItem.file ? 'border-indigo-400 bg-indigo-50' : 'border-slate-200 hover:border-indigo-300 hover:bg-slate-50'}`}
                    >
                      {newItem.file ? (
                        <div className="text-center">
                          <Check className="mx-auto text-indigo-600 mb-1" size={24} />
                          <p className="text-indigo-700 font-bold text-xs truncate max-w-[200px]">{newItem.file.name}</p>
                        </div>
                      ) : (
                        <div className="text-center">
                          <FileUp className="mx-auto text-slate-300 mb-1" size={24} />
                          <p className="text-slate-500 text-xs">PDF 선택</p>
                        </div>
                      )}
                    </label>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700 font-bold">관련 웹 링크 (URL)</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                      <LinkIcon size={16} />
                    </div>
                    <input 
                      type="url" 
                      className="w-full pl-10 pr-4 py-11 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                      placeholder="https://example.com"
                      value={newItem.link}
                      onChange={(e) => setNewItem({...newItem, link: e.target.value})}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700">프로젝트 요약 설명 *</label>
                <textarea 
                  required
                  rows="2"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  placeholder="고객사가 한 눈에 파악할 수 있도록 핵심 내용을 적어주세요."
                  value={newItem.description}
                  onChange={(e) => setNewItem({...newItem, description: e.target.value})}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <label className="text-sm font-bold text-slate-700">셀링 포인트 추가</label>
                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      className="flex-1 px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all text-sm"
                      placeholder="강점을 입력하세요"
                      value={currentPoint}
                      onChange={(e) => setCurrentPoint(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), (() => {
                        if (currentPoint) {
                          setNewItem({ ...newItem, sellingPoints: [...newItem.sellingPoints, currentPoint] });
                          setCurrentPoint("");
                        }
                      })())}
                    />
                    <button type="button" onClick={() => {
                      if (currentPoint) {
                        setNewItem({ ...newItem, sellingPoints: [...newItem.sellingPoints, currentPoint] });
                        setCurrentPoint("");
                      }
                    }} className="px-4 py-2 bg-slate-100 text-slate-600 rounded-lg font-bold text-xs">추가</button>
                  </div>
                </div>
                <div className="space-y-4">
                  <label className="text-sm font-bold text-slate-700">검색용 태그</label>
                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      className="flex-1 px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all text-sm"
                      placeholder="#태그 입력"
                      value={currentTag}
                      onChange={(e) => setCurrentTag(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), (() => {
                        if (currentTag && !newItem.tags.includes(currentTag)) {
                          setNewItem({ ...newItem, tags: [...newItem.tags, currentTag] });
                          setCurrentTag("");
                        }
                      })())}
                    />
                    <button type="button" onClick={() => {
                      if (currentTag && !newItem.tags.includes(currentTag)) {
                        setNewItem({ ...newItem, tags: [...newItem.tags, currentTag] });
                        setCurrentTag("");
                      }
                    }} className="px-4 py-2 bg-slate-100 text-slate-600 rounded-lg font-bold text-xs">추가</button>
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-slate-100 flex gap-4">
                <button 
                  type="submit"
                  className="flex-1 bg-indigo-600 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-indigo-700 shadow-xl shadow-indigo-100 transition-all"
                >
                  <Save size={20} />
                  저장하기
                </button>
                <button 
                  type="button"
                  onClick={() => setViewMode('search')}
                  className="px-8 py-4 bg-white border border-slate-200 text-slate-500 rounded-2xl font-bold hover:bg-slate-50 transition-all"
                >
                  취소
                </button>
              </div>
            </form>
          </div>
        )}

        {viewMode === 'preview' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Selected Items List */}
            <div className="lg:col-span-7 space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                  <Check className="text-blue-600" />
                  선택된 레퍼런스 목록 ({selectedItems.length})
                </h2>
                <button 
                  onClick={() => setSelectedIds([])}
                  className="text-xs text-red-500 font-bold hover:underline"
                >
                  전체 선택 해제
                </button>
              </div>
              
              <div className="space-y-4">
                {selectedItems.map((item, idx) => (
                  <div key={item.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm relative group">
                    <div className="flex gap-4">
                      <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center font-bold shrink-0">
                        {idx + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start">
                          <h4 className="font-bold text-slate-800 truncate">{item.title}</h4>
                          <button 
                            onClick={() => toggleSelection(item.id)}
                            className="text-slate-300 hover:text-red-500 transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                        {item.link && (
                          <div className="flex items-center gap-1.5 text-[10px] text-blue-500 font-bold mt-1">
                            <LinkIcon size={10} />
                            {item.link}
                          </div>
                        )}
                        <p className="text-xs text-slate-500 mt-2 line-clamp-1">{item.description}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Merge Action & Links Panel */}
            <div className="lg:col-span-5 space-y-6">
              {/* PDF Merge Card */}
              <div className="bg-slate-900 rounded-3xl p-8 text-white shadow-2xl relative overflow-hidden">
                <div className="relative z-10">
                  <h3 className="text-xl font-bold mb-4">PDF 병합 및 다운로드</h3>
                  <button 
                    disabled={isMerging || !isLibraryLoaded}
                    onClick={mergeAndDownloadPDFs}
                    className={`w-full py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all shadow-xl ${isMerging ? 'bg-slate-700 text-slate-400' : 'bg-blue-600 hover:bg-blue-500 shadow-blue-900/20 active:scale-95'}`}
                  >
                    {isMerging ? (
                      <><Loader2 size={20} className="animate-spin" /> 병합 중...</>
                    ) : (
                      <><Download size={20} /> 통합 PDF 다운로드</>
                    )}
                  </button>
                </div>
                <div className="absolute -right-20 -bottom-20 w-64 h-64 bg-blue-600/10 rounded-full blur-3xl"></div>
              </div>

              {/* Links Aggregator Card */}
              <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-lg flex flex-col h-[400px]">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                    <Mail className="text-indigo-600" size={18} />
                    레퍼런스 링크 리스트
                  </h3>
                  <button 
                    onClick={copyLinksToClipboard}
                    disabled={!aggregatedLinksText}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${copyStatus ? 'bg-green-500 text-white' : 'bg-indigo-50 text-indigo-600 hover:bg-indigo-600 hover:text-white'}`}
                  >
                    {copyStatus ? <><Check size={14} /> 복사됨!</> : <><Copy size={14} /> 리스트 복사</>}
                  </button>
                </div>
                
                <div className="flex-1 bg-slate-50 rounded-xl border border-slate-100 p-4 overflow-y-auto">
                  {aggregatedLinksText ? (
                    <pre className="whitespace-pre-wrap font-mono text-[11px] text-slate-700 leading-relaxed">
                      {aggregatedLinksText}
                    </pre>
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-2">
                      <AlertCircle size={32} opacity={0.3} />
                      <p className="text-xs">링크가 등록된 레퍼런스가 없습니다.</p>
                    </div>
                  )}
                </div>
                
                <p className="mt-4 text-[10px] text-slate-400 leading-tight italic">
                  * 위 텍스트를 복사하여 이메일이나 제안서의 "관련 레퍼런스 링크" 섹션에 바로 활용하세요.
                </p>
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 p-4 mt-auto">
        <div className="max-w-6xl mx-auto flex justify-between items-center text-slate-400 text-[10px]">
          <p>© 2025 PDF Portfolio Packager</p>
          {selectedIds.length > 0 && (
            <div className="bg-blue-50 text-blue-600 px-3 py-1 rounded-full font-bold">
              {selectedIds.length}개 선택됨
            </div>
          )}
        </div>
      </footer>
    </div>
  );
}