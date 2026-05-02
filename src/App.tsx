import React, { useState, useRef } from 'react';
import { Camera, Upload, X, Wallet, Calculator, Image as ImageIcon, School, Hash, AlertTriangle, CheckCircle, FileText, Send, Globe, Languages, Download } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { analyzeSchoolInfrastructure } from './services/geminiService';
import { AuditAnalysis, BudgetStatus } from './types';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

type ReportTab = 'english' | 'urdu' | 'roman' | 'official';

export default function App() {
  const [budget, setBudget] = useState<string>('50000');
  const [schoolName, setSchoolName] = useState<string>('');
  const [emisCode, setEmisCode] = useState<string>('');
  const [images, setImages] = useState<string[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<AuditAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ReportTab>('english');
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    files.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImages(prev => [...prev, reader.result as string]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const runAnalysis = async () => {
    if (images.length === 0 || !budget || !schoolName || !emisCode) {
      setError("Tamam maloomat (Name, EMIS, Budget, Image) lazmi hain.");
      return;
    }
    
    setIsAnalyzing(true);
    setError(null);
    try {
      const result = await analyzeSchoolInfrastructure(images, parseFloat(budget), schoolName, emisCode);
      setAnalysis(result);
      setActiveTab('english');
    } catch (err) {
      console.error(err);
      setError("Enterprise Audit fail ho gaya. Baraye maharbani dobara koshish karein.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const reset = () => {
    setImages([]);
    setAnalysis(null);
    setError(null);
  };

  const downloadPDF = () => {
    if (!analysis) return;

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();

    // Header
    doc.setFillColor(0, 102, 0); // Pakistan Green
    doc.rect(0, 0, pageWidth, 40, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.text('Bachat-Edu Enterprise Engine', 14, 20);
    doc.setFontSize(10);
    doc.text('Maintenance Strategic Deck • Infrastructure Audit Report', 14, 28);

    // School Info
    doc.setTextColor(60, 60, 60);
    doc.setFontSize(14);
    doc.text(`School: ${analysis.school_info.name}`, 14, 55);
    doc.setFontSize(10);
    doc.text(`EMIS Code: ${analysis.school_info.emis}`, 14, 62);
    doc.text(`Date: ${new Date().toLocaleDateString()}`, 14, 69);
    doc.text(`Budget: Rs. ${parseFloat(budget).toLocaleString()}`, 14, 76);

    // Audit Stats
    autoTable(doc, {
      startY: 85,
      head: [['Metric', 'Value', 'Status']],
      body: [
        ['Total Estimated Cost', `Rs. ${analysis.total_cost.toLocaleString()}`, analysis.budget_status === BudgetStatus.WITHIN_LIMIT ? 'WITHIN LIMIT' : 'EXCEEDS LIMIT'],
        ['Priority Score', `${analysis.priority_score}/10`, analysis.fraud_check_status === 'VERIFIED_AUTHENTIC' ? 'AUTHENTIC' : 'FLAGGED'],
      ],
      headStyles: { fillColor: [0, 102, 0] },
    });

    // Issues Table
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Detailed Assessment of Repairs', 14, (doc as any).lastAutoTable.finalY + 15);
    
    const tableData = analysis.detected_issues.map(issue => [
      issue.item,
      issue.issue,
      `Rs. ${issue.cost.toLocaleString()}`,
      issue.priority.toUpperCase(),
      `${issue.impact_score}/10`
    ]);

    autoTable(doc, {
      startY: (doc as any).lastAutoTable.finalY + 20,
      head: [['Item', 'Issue Description', 'Est. Cost', 'Priority', 'Impact']],
      body: tableData,
      headStyles: { fillColor: [0, 102, 0] },
      columnStyles: {
        2: { halign: 'right' },
        4: { halign: 'center' }
      }
    });

    // Images Section
    if (images.length > 0) {
      doc.addPage();
      doc.setFontSize(16);
      doc.text('Evidence & Visual Documentation', 14, 20);
      
      let yOffset = 30;
      const imgWidth = (pageWidth - 40) / 2;
      const imgHeight = 60;

      images.forEach((img, i) => {
        const x = 14 + (i % 2) * (imgWidth + 12);
        if (i > 0 && i % 2 === 0) yOffset += imgHeight + 15;
        
        // Add image to PDF
        try {
          doc.addImage(img, 'JPEG', x, yOffset, imgWidth, imgHeight);
        } catch (e) {
          console.error("Error adding image to PDF", e);
        }
      });
    }

    // Official Summary
    doc.addPage();
    doc.setFontSize(16);
    doc.text('Official Audit Summary', 14, 20);
    doc.setFontSize(10);
    doc.setFont('courier', 'normal');
    const splitText = doc.splitTextToSize(analysis.official_summary, pageWidth - 28);
    doc.text(splitText, 14, 35);

    doc.save(`AuditReport_${analysis.school_info.emis}.pdf`);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center py-8 px-4 md:px-8" id="app-root">
      <header className="w-full max-w-5xl mb-8 flex items-center justify-between" id="header">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-pakistan-green rounded-xl text-white shadow-lg relative group">
            <Calculator size={32} />
            <span className="absolute -top-2 -right-2 bg-pakistan-gold text-pakistan-green text-[10px] font-black px-1.5 py-0.5 rounded-md border border-white">ENT</span>
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900" id="app-title">Bachat-Edu Enterprise</h1>
            <p className="text-slate-500 font-medium">Advanced Infrastructure Audit & Fraud Detection</p>
          </div>
        </div>
        <div className="hidden md:block text-right">
          <p className="text-xs font-bold uppercase tracking-widest text-pakistan-green">Operational Framework v2.0</p>
          <p className="text-sm font-medium text-slate-400">Resource Optimization Initiative</p>
        </div>
      </header>

      <main className="w-full max-w-5xl space-y-6" id="main-content">
        {!analysis ? (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-3xl shadow-xl border border-slate-200 p-6 md:p-10 space-y-8"
            id="input-section"
          >
            {/* Identity Inputs */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  <School size={12} className="text-pakistan-green" />
                  School Name
                </label>
                <input 
                  type="text" 
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-100 rounded-xl focus:border-pakistan-green focus:bg-white transition-all outline-none font-medium"
                  placeholder="e.g. Govt High School Lahore"
                />
              </div>
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  <Hash size={12} className="text-pakistan-green" />
                  EMIS Code
                </label>
                <input 
                  type="text" 
                  value={emisCode}
                  onChange={(e) => setEmisCode(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-100 rounded-xl focus:border-pakistan-green focus:bg-white transition-all outline-none font-medium"
                  placeholder="e.g. 35220000"
                />
              </div>
            </div>

            <div className="space-y-4" id="budget-input-group">
              <label className="flex items-center gap-2 text-sm font-bold text-slate-700 uppercase tracking-wider">
                <Wallet size={16} className="text-pakistan-green" />
                Monthly NSB Budget (PKR)
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">Rs.</span>
                <input 
                  type="number" 
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  className="w-full pl-12 pr-4 py-4 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-pakistan-green focus:bg-white transition-all outline-none font-display text-2xl font-bold text-slate-800"
                  placeholder="Enter Budget Amount"
                />
              </div>
            </div>

            <div className="space-y-4" id="image-upload-group">
              <label className="flex items-center gap-2 text-sm font-bold text-slate-700 uppercase tracking-wider">
                <Camera size={16} className="text-pakistan-green" />
                Infrastructure Audit Photos (Multi-Image Support)
              </label>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {images.map((img, idx) => (
                  <div key={idx} className="relative aspect-square rounded-2xl overflow-hidden border-2 border-white shadow-md group">
                    <img src={img} alt={`Upload ${idx}`} className="w-full h-full object-cover" />
                    <button 
                      onClick={() => removeImage(idx)}
                      className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
                
                {images.length < 4 && (
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="aspect-square border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center gap-2 hover:border-pakistan-green hover:bg-green-50 transition-all text-slate-400 hover:text-pakistan-green"
                  >
                    <Upload size={24} />
                    <span className="text-[10px] font-bold uppercase tracking-tight">Add Image</span>
                  </button>
                )}
              </div>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleImageUpload} 
                multiple
                accept="image/*" 
                className="hidden" 
              />
            </div>

            <button 
              onClick={runAnalysis}
              disabled={images.length === 0 || isAnalyzing}
              className={`w-full py-5 rounded-2xl font-display text-xl font-bold transition-all shadow-xl flex items-center justify-center gap-3 ${
                images.length === 0 || isAnalyzing 
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none' 
                  : 'bg-pakistan-green text-white hover:scale-[1.02] active:scale-[0.98]'
              }`}
            >
              {isAnalyzing ? (
                <>
                  <div className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin" />
                  Running Enterprise Audit...
                </>
              ) : (
                <>
                  <Calculator size={24} />
                  Execute Comprehensive Audit
                </>
              )}
            </button>

            {error && (
              <p className="text-red-500 text-center font-bold bg-red-50 p-4 rounded-xl border border-red-100">{error}</p>
            )}
          </motion.div>
        ) : (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-6 pb-12"
            id="results-view"
          >
            {/* Fraud Alert Banner */}
            {analysis.fraud_check_status === 'FLAGGED' && (
              <div className="bg-red-500 text-white p-6 rounded-3xl shadow-xl flex items-center gap-4 border-4 border-white">
                <AlertTriangle size={40} className="shrink-0" />
                <div>
                  <h3 className="text-xl font-bold uppercase tracking-tight">Security Hard-Stop Triggered</h3>
                  <p className="font-medium opacity-90">{analysis.fraud_description}</p>
                </div>
              </div>
            )}

            {/* Enterprise Dashboard Top Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-white rounded-3xl p-6 shadow-xl border border-slate-200 flex flex-col justify-center">
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <h2 className="text-2xl font-black text-slate-900 leading-none">{analysis.school_info.name}</h2>
                    <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.2em] mt-2">EMIS Code: {analysis.school_info.emis}</p>
                  </div>
                  <div className={`px-4 py-2 rounded-xl border flex items-center gap-2 ${
                    analysis.fraud_check_status === 'VERIFIED_AUTHENTIC' 
                      ? 'bg-green-50 border-green-200 text-green-700' 
                      : 'bg-red-50 border-red-200 text-red-700'
                  }`}>
                    {analysis.fraud_check_status === 'VERIFIED_AUTHENTIC' ? <CheckCircle size={16} /> : <AlertTriangle size={16} />}
                    <span className="text-xs font-black uppercase tracking-widest">{analysis.fraud_check_status === 'VERIFIED_AUTHENTIC' ? 'Verified Audit' : 'Fraud Alert'}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Cost</p>
                    <p className="text-2xl font-black text-slate-900">Rs. {analysis.total_cost.toLocaleString()}</p>
                  </div>
                  <div className={`p-4 rounded-2xl border ${
                    analysis.budget_status === BudgetStatus.WITHIN_LIMIT ? 'bg-green-50 border-green-100' : 'bg-red-50 border-red-100'
                  }`}>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Budget Flow</p>
                    <p className={`text-xl font-black ${analysis.budget_status === BudgetStatus.WITHIN_LIMIT ? 'text-green-700' : 'text-red-700'}`}>
                      {analysis.budget_status === BudgetStatus.WITHIN_LIMIT ? '✓ Balanced' : '⚠ Deficit'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-pakistan-green rounded-3xl p-6 shadow-xl flex flex-col items-center justify-center text-center text-white relative overflow-hidden">
                <div className="absolute top-0 right-0 p-8 opacity-10">
                  <Calculator size={120} />
                </div>
                <p className="text-xs font-bold uppercase tracking-[0.3em] opacity-60 mb-2">Impact Priority Score</p>
                <div className="text-7xl font-black mb-2">{analysis.priority_score}</div>
                <div className="w-full bg-white/20 h-2 rounded-full overflow-hidden mb-4">
                  <div className="bg-pakistan-gold h-full" style={{ width: `${analysis.priority_score * 10}%` }} />
                </div>
                <p className="text-[10px] font-bold opacity-80 max-w-[150px]">Calculated based on Safety, Health, and Basic Learning Needs</p>
              </div>
            </div>

            {/* Issue List */}
            <div className="bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden">
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-xl font-bold flex items-center gap-2">
                  <ImageIcon size={20} className="text-pakistan-green" />
                  Detailed Assessment
                </h3>
                <span className="text-xs text-slate-400 font-bold">Consolidated from {images.length} view(s)</span>
              </div>
              <div className="divide-y divide-slate-100">
                {analysis.detected_issues.map((issue, idx) => (
                  <div key={idx} className="p-5 flex items-center justify-between group hover:bg-slate-50 transition-colors">
                    <div className="flex gap-4">
                      <div className={`w-1 font-black shrink-0 ${
                        issue.color_code === 'red' ? 'bg-red-500' :
                        issue.color_code === 'yellow' ? 'bg-amber-500' : 'bg-blue-500'
                      }`} />
                      <div>
                        <h4 className="font-bold text-slate-900">{issue.item}</h4>
                        <p className="text-xs text-slate-500 line-clamp-1">{issue.issue}</p>
                        <div className="mt-2 flex gap-2">
                          <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${
                            issue.color_code === 'red' ? 'text-red-600 bg-red-100' :
                            issue.color_code === 'yellow' ? 'text-amber-600 bg-amber-100' : 'text-blue-600 bg-blue-100'
                          }`}>
                            {issue.priority}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-black text-slate-800">Rs. {issue.cost.toLocaleString()}</p>
                      <p className="text-[10px] font-bold text-slate-400">Impact Score: {issue.impact_score}/10</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Language & Output Dashboard */}
            <div className="bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden" id="report-dashboard">
              <div className="bg-slate-50 border-b border-slate-100 px-4 flex overflow-x-auto no-scrollbar">
                {(['english', 'urdu', 'roman', 'official'] as ReportTab[]).map(tab => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-6 py-4 text-xs font-bold uppercase tracking-widest whitespace-nowrap transition-all border-b-4 ${
                      activeTab === tab ? 'border-pakistan-green text-pakistan-green bg-white' : 'border-transparent text-slate-400 hover:text-slate-600'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {tab === 'english' && <Globe size={14} />}
                      {tab === 'urdu' && <Languages size={14} />}
                      {tab === 'roman' && <Send size={14} />}
                      {tab === 'official' && <FileText size={14} />}
                      {tab === 'roman' ? 'WhatsApp (Roman)' : tab}
                    </div>
                  </button>
                ))}
              </div>

              <div className="p-8 min-h-[300px]">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    className="prose prose-slate max-w-none"
                  >
                    {activeTab === 'english' && (
                      <div className="space-y-4">
                         <h4 className="text-slate-400 text-xs font-black uppercase tracking-widest">Enterprise English Analysis</h4>
                         <p className="text-slate-700 leading-relaxed font-medium">{analysis.english_report}</p>
                      </div>
                    )}
                    {activeTab === 'urdu' && (
                      <div className="space-y-4 text-right" dir="rtl">
                         <h4 className="text-slate-400 text-xs font-black uppercase tracking-widest text-left" dir="ltr">Urdu Technical Script</h4>
                         <p className="text-2xl text-slate-800 leading-loose py-4 font-urdu">{analysis.urdu_report}</p>
                      </div>
                    )}
                    {activeTab === 'roman' && (
                      <div className="space-y-4">
                         <h4 className="text-slate-400 text-xs font-black uppercase tracking-widest">WhatsApp Communication Layer</h4>
                         <div className="bg-[#DCF8C6] p-6 rounded-2xl border border-green-200 relative shadow-sm text-slate-800 font-medium whitespace-pre-wrap leading-relaxed">
                            {analysis.roman_urdu_report}
                         </div>
                      </div>
                    )}
                    {activeTab === 'official' && (
                      <div className="space-y-4 bg-slate-50 p-8 border border-slate-200 rounded-2xl shadow-inner relative overflow-hidden">
                         <div className="absolute top-0 right-0 p-12 opacity-5 scale-[4]">
                           <School size={100} />
                         </div>
                         <h4 className="text-slate-400 text-xs font-black uppercase tracking-widest mb-6">Official Audit Summary (Authority Copy)</h4>
                         <div className="bg-white p-8 border border-slate-300 shadow-md whitespace-pre-wrap font-mono text-xs leading-relaxed text-slate-900">
                            {analysis.official_summary}
                         </div>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="p-6 bg-slate-50 border-t border-slate-100 flex gap-4">
                 <button 
                  onClick={() => {
                    const textMap = {
                      english: analysis.english_report,
                      urdu: analysis.urdu_report,
                      roman: analysis.roman_urdu_report,
                      official: analysis.official_summary
                    };
                    navigator.clipboard.writeText(textMap[activeTab]);
                    alert("Report text copied to clipboard!");
                  }}
                  className="flex-1 py-4 bg-pakistan-green text-white rounded-2xl font-bold flex items-center justify-center gap-2 hover:brightness-110 active:scale-95 transition-all shadow-lg"
                 >
                   Copy {activeTab.toUpperCase()} Text
                 </button>
                 <button 
                  onClick={downloadPDF}
                  className="flex-1 py-4 bg-slate-900 text-white rounded-2xl font-bold flex items-center justify-center gap-2 hover:brightness-110 active:scale-95 transition-all shadow-lg"
                >
                  <Download size={18} />
                  Download Strategic Deck (PDF)
                </button>
                 <button 
                  onClick={reset}
                  className="px-8 py-4 bg-white border-2 border-green-100 text-pakistan-green rounded-2xl font-bold hover:bg-green-50 active:scale-95 transition-all"
                 >
                   New Enterprise Audit
                 </button>
              </div>
            </div>
          </motion.div>
        )}
      </main>

      <footer className="mt-16 text-slate-400 text-[10px] font-bold uppercase tracking-[0.4em] text-center pb-8" id="footer">
        Bachat-Edu Enterprise Engine 2.0 • Data Security & Financial Transparency • Gov of Pakistan
      </footer>
    </div>
  );
}
