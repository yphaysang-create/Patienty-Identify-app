
import React, { useState, useEffect } from 'react';
import { AssessmentQuestion } from '../types';
import { analyzeAssessmentResult } from '../services/geminiService';
import { saveAssessmentToGAS } from '../services/sheetService';
import { 
  CheckCircle, 
  ArrowRight, 
  RotateCcw, 
  BarChart2, 
  ShieldCheck, 
  UserCheck, 
  Beaker, 
  Stethoscope, 
  Droplet, 
  AlertCircle,
  Trophy,
  Medal,
  Star,
  Zap
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { Badge } from '../types';

const BADGES: Badge[] = [
  { id: 'champion', name: 'Safety Champion', description: 'ปฏิบัติครบถ้วน 100%', icon: 'Trophy', color: 'text-yellow-500' },
  { id: 'master', name: 'Compliance Master', description: 'ปฏิบัติถูกต้องมากกว่า 90%', icon: 'Medal', color: 'text-indigo-500' },
  { id: 'guardian', name: 'Safety Guardian', description: 'ปฏิบัติถูกต้องมากกว่า 80%', icon: 'ShieldCheck', color: 'text-emerald-500' },
  { id: 'star', name: 'Rising Star', description: 'เริ่มต้นการเรียนรู้ความปลอดภัย', icon: 'Star', color: 'text-amber-500' },
];

// Questions derived directly from the OCR Compliance Checklist (SP-BQP-002-205-03)
// Expanded to 12 points to match the user's Google Sheet structure
const COMPLIANCE_QUESTIONS: AssessmentQuestion[] = [
  {
    id: 1,
    question: "1. ขั้นตอนทั่วไป: คุณได้สแกน Barcode หรือใช้ตัวบ่งชี้อย่างน้อย 2 อย่าง (ชื่อ-สกุล, วันเกิด, อายุ หรือเลขบัตรประชาชน) หรือไม่?",
    options: ["ปฏิบัติครบถ้วนทุกครั้ง", "ปฏิบัติเป็นบางครั้ง", "ไม่ได้ปฏิบัติ", "ไม่มีข้อมูล"],
    category: 'behavior'
  },
  {
    id: 2,
    question: "2. การรับใหม่/รับย้าย: คุณได้สแกน QR Code จากป้ายข้อมือทุกครั้งเพื่อยืนยันตัวตน หรือใช้ตัวบ่งชี้อย่างน้อย 2 อย่าง (ชื่อ-สกุล, วันเกิด, อายุ หรือเลขบัตรประชาชน) หรือไม่?",
    options: ["ปฏิบัติครบถ้วนทุกครั้ง", "ปฏิบัติเป็นบางครั้ง", "ไม่ได้ปฏิบัติ", "ไม่มีข้อมูล"],
    category: 'behavior'
  },
  {
    id: 3,
    question: "3. การตรวจสอบ: คุณได้สแกน QR Code เพื่อตรวจสอบความถูกต้องกับป้ายข้อมือหรือใช้ตัวบ่งชี้อย่างน้อย 2 อย่าง (ชื่อ-สกุล, วันเกิด, อายุ หรือเลขบัตรประชาชน)กับอุปกรณ์เก็บสิ่งส่งตรวจหรือไม่?",
    options: ["ปฏิบัติครบถ้วนทุกครั้ง", "ปฏิบัติเป็นบางครั้ง", "ไม่ได้ปฏิบัติ", "ไม่มีข้อมูล"],
    category: 'behavior'
  },
  {
    id: 4,
    question: "4. ผ่าตัด/หัตถการ: คุณได้สแกน QR Code ระบุตัวตนหรือใช้ตัวบ่งชี้อย่างน้อย 2 อย่าง (ชื่อ-สกุล, วันเกิด, อายุ หรือเลขบัตรประชาชน) เทียบกับแฟ้มประวัติก่อนส่ง OR ทุกครั้งหรือไม่?",
    options: ["ปฏิบัติครบถ้วนทุกครั้ง", "ปฏิบัติเป็นบางครั้ง", "ไม่ได้ปฏิบัติ", "ไม่มีข้อมูล"],
    category: 'behavior'
  },
  {
    id: 5,
    question: "5. การให้ยา: คุณได้ถามชื่อ-นามสกุล วันเดือนปีเกิด และตรวจสอบร่วมกับ MAR (Medical Administration Record) ทุกครั้งหรือไม่?",
    options: ["ปฏิบัติครบถ้วนทุกครั้ง", "ปฏิบัติเป็นบางครั้ง", "ไม่ได้ปฏิบัติ", "ไม่มีข้อมูล"],
    category: 'behavior'
  },
  {
    id: 6,
    question: "6. จองเลือด (ระบบ HIS): คุณได้ตรวจสอบคำสั่งใน HIS และพิมพ์ใบขอเลือดพร้อมลงลายมือชื่อผู้คีย์และผู้ตรวจสอบหรือไม่?",
    options: ["ปฏิบัติครบถ้วนทุกครั้ง", "ปฏิบัติเป็นบางครั้ง", "ไม่ได้ปฏิบัติ", "ไม่มีข้อมูล"],
    category: 'behavior'
  },
  {
    id: 7,
    question: "7. จองเลือด (การเตรียม): คุณได้เตรียมหลอดเลือดและสอบถามชื่อ-สกุล/วันเกิด จากผู้ป่วยหรือญาติก่อนเจาะเลือดหรือไม่?",
    options: ["ปฏิบัติครบถ้วนทุกครั้ง", "ปฏิบัติเป็นบางครั้ง", "ไม่ได้ปฏิบัติ", "ไม่มีข้อมูล"],
    category: 'behavior'
  },
  {
    id: 8,
    question: "8. จองเลือด (การเจาะ): คุณได้เจาะเลือดและใส่หลอดต่อหน้าผู้ป่วย พร้อมลงชื่อในสติ๊กเกอร์ข้างหลอดเลือดทุกครั้งหรือไม่?",
    options: ["ปฏิบัติครบถ้วนทุกครั้ง", "ปฏิบัติเป็นบางครั้ง", "ไม่ได้ปฏิบัติ", "ไม่มีข้อมูล"],
    category: 'behavior'
  },
  {
    id: 9,
    question: "9. การเบิกเลือด: คุณได้ตรวจสอบชนิด จำนวน และชื่อ-สกุล HN ให้ถูกต้องครบถ้วนก่อนคีย์เบิกในระบบคอมพิวเตอร์หรือไม่?",
    options: ["ปฏิบัติครบถ้วนทุกครั้ง", "ปฏิบัติเป็นบางครั้ง", "ไม่ได้ปฏิบัติ", "ไม่มีข้อมูล"],
    category: 'behavior'
  },
  {
    id: 10,
    question: "10. การให้เลือด: คุณได้ทำ Independent Double Check (2 คน) หรือ 7 See และสแกน QR ก่อนเริ่มให้เลือดทุกครั้งหรือไม่?",
    options: ["ปฏิบัติครบถ้วนทุกครั้ง", "ปฏิบัติเป็นบางครั้ง", "ไม่ได้ปฏิบัติ", "ไม่มีข้อมูล"],
    category: 'behavior'
  },
  {
    id: 11,
    question: "11. การวัดสัญาณชีพ: สอบถาม ชื่อ-สกุล และ วัน เดือน ปีเกิด หรือ อายุ เลขบัตรประจำตัวประชาชน หรือ Barcode ในบัตรนัดหรือป้ายข้อมือหรือไม่",
    options: ["ปฏิบัติครบถ้วนทุกครั้ง", "ปฏิบัติเป็นบางครั้ง", "ไม่ได้ปฏิบัติ", "ไม่มีข้อมูล"],
    category: 'behavior'
  }
];

interface AssessmentProps {
  isSelfAssessment?: boolean;
}

const Assessment: React.FC<AssessmentProps> = ({ isSelfAssessment = false }) => {
  const [currentStep, setCurrentStep] = useState(-1); // -1 for Pre-assessment form
  const [userName, setUserName] = useState('');
  const [unit, setUnit] = useState('');
  const [position, setPosition] = useState('');
  const [testerName, setTesterName] = useState(isSelfAssessment ? 'ประเมินตนเอง' : '');
  const [userExperience, setUserExperience] = useState('');
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [showResult, setShowResult] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [earnedBadges, setEarnedBadges] = useState<Badge[]>([]);
  const [points, setPoints] = useState(0);

   const isPnOrNa = position && (
    position.toUpperCase().includes('PN') || 
    position.toUpperCase().includes('NA') ||
    position.includes('ผู้ช่วยพยาบาล') ||
    position.includes('พยาบาลเทคนิค')
  );
  const shouldSkip = isSelfAssessment && isPnOrNa;

  const activeQuestions = shouldSkip 
    ? COMPLIANCE_QUESTIONS.filter(q => q.id !== 5 && q.id !== 7 && q.id !== 8)
    : COMPLIANCE_QUESTIONS;

  // Sync testerName if isSelfAssessment property changes or mounts
  useEffect(() => {
    if (isSelfAssessment) {
      setTesterName('ประเมินตนเอง');
    } else if (testerName === 'ประเมินตนเอง') {
      setTesterName('');
    }
  }, [isSelfAssessment]);

  // Auto-submit when assessment is finished
  useEffect(() => {
    if (showResult && submitStatus === 'idle' && !isSubmitting) {
      handleSubmit();
    }
  }, [showResult]);

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    const activeTesterName = isSelfAssessment ? 'ประเมินตนเอง' : testerName;
    if (userName && unit && position && activeTesterName && userExperience) {
      if (isSelfAssessment) {
        setTesterName('ประเมินตนเอง');
      }
      setCurrentStep(0);
    }
  };

  const handleAnswer = (optionIndex: number) => {
    const newAnswers = [...answers, optionIndex];
    setAnswers(newAnswers);
    if (currentStep < activeQuestions.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      setShowResult(true);
    }
  };

  const calculateRawScore = () => {
    let score = 0;
    answers.forEach((ans) => {
      if (ans === 0) score += 1;
      else if (ans === 1) score += 0.5;
    });
    return score;
  };

  const calculateCompliancePercentage = () => {
    let totalScore = 0;
    let validAnswersCount = 0;

    answers.forEach((ans) => {
      if (ans === 3) return; // Skip "ไม่มีข้อมูล"
      
      validAnswersCount++;
      if (ans === 0) totalScore += 100;
      else if (ans === 1) totalScore += 50;
    });

    if (validAnswersCount === 0) return 0;
    return Math.round(totalScore / validAnswersCount);
  };

  const calculatePointsAndBadges = (percentage: number) => {
    let earnedPoints = percentage * 10;
    if (percentage === 100) earnedPoints += 500; // Bonus for perfect score
    
    const newBadges: Badge[] = [];
    if (percentage === 100) newBadges.push(BADGES[0]);
    if (percentage >= 90) newBadges.push(BADGES[1]);
    if (percentage >= 80) newBadges.push(BADGES[2]);
    if (percentage > 0) newBadges.push(BADGES[3]);

    setPoints(earnedPoints);
    setEarnedBadges(newBadges);
    return { earnedPoints, newBadges };
  };

  const getWrongAnswers = () => {
    return answers
      .map((ans, idx) => {
        if (ans === 1 || ans === 2) {
          return `ข้อ ${activeQuestions[idx].id}: ${activeQuestions[idx].options[ans]}`;
        }
        return null;
      })
      .filter(Boolean) as string[];
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setSubmitStatus('idle');
    
    const rawScore = calculateRawScore();
    const complianceRate = calculateCompliancePercentage();
    calculatePointsAndBadges(complianceRate);
    const wrongAnswers = getWrongAnswers();
    
    // Prepare expert fallbacks in case AI is offline or has issues
    const defaultImprovement = wrongAnswers.length > 0 ? wrongAnswers.join(', ') : "ไม่มีข้อปฏิบัติที่ผิดพลาด ปฏิบัติได้ถูกต้องสมบูรณ์แบบ 100%";
    let defaultAiAdvice = "การปฏิบัติงานถูกต้องสอดคล้องตามมาตรฐาน SOP-SP-BQP-002-205-03";
    
    if (complianceRate === 100) {
      defaultAiAdvice = "จากการประเมินผู้ใช้ปฏิบัติงานระบุตัวตนผู้ป่วยได้ดีเยี่ยมครบถ้วนร้อยละ 100 สอดคล้องตามมาตรฐานความปลอดภัยโรงพยาบาล แนะนำให้ปฏิบัติดีอย่างต่อเนื่องและเป็นโมเดลต้นแบบ (Safety Idol) ประจำหน่วยงานเพื่อบรรลุเป้าหมาย Zero Identification Error ต่อไป";
    } else if (complianceRate >= 90) {
      defaultAiAdvice = "ผ่านเกณฑ์ระดับปฏิบัติงานดีเยี่ยม (Compliance Score ระดับสูงพิเศษ) พบโอกาสพัฒนายืนยันตัวตนในบางครั้งเท่านั้น ควรเน้นย้ำความตระหนักรู้เฉพาะส่วนที่ขาดเพื่อความปลอดภัยขั้นสูงสุดในการดูแลผู้ป่วย";
    } else if (complianceRate >= 80) {
      defaultAiAdvice = "ระดับการระบุตัวตนมีความถูกต้องอยู่ในเกณฑ์ยอมรับได้ ควรทบทวนความเข้าใจในจุดที่คลาดเคลื่อนให้ครบถ้วนก่อนการปฏิบัติหน้าที่ และรักษาวินัยความระมัดระวังในการดูแลผู้ป่วยโดยใช้สติ๊กเกอร์ Barcode หรือชื่อผู้ป่วยร่วมด้วยทุกครั้ง";
    } else {
      defaultAiAdvice = "ระดับความถูกต้องในการระบุตัวตนต่ำกว่าเกณฑ์มาตรฐานความปลอดภัยของทีมการพยาบาล สมควรได้รับการแนะแนวทางปฏิบัติ (Re-training) จากหัวหน้าหอผู้ป่วยหรือ Clinical Mentor ด้านการพยาบาลศัลยกรรม และทบทวนสาระสำคัญของแผนความปลอดภัยทางการแพทย์อย่างใกล้ชิดเพื่อพัฒนาตนเอง";
    }

    let finalImprovement = defaultImprovement;
    let finalAiAdvice = defaultAiAdvice;

    // 1. Fetch deep analysis from AI first
    try {
      const aiResponse = await analyzeAssessmentResult({
        userName,
        testerName: isSelfAssessment ? 'ประเมินตนเอง' : testerName,
        unit,
        position,
        experience: parseInt(userExperience) || 0,
        score: rawScore,
        wrongAnswers,
        isSelf: isSelfAssessment,
        totalQuestions: activeQuestions.length
      });
      
      if (aiResponse) {
        const cleanJson = aiResponse.replace(/```json/g, '').replace(/```/g, '').trim();
        const parsedAnalysis = JSON.parse(cleanJson);
        finalImprovement = parsedAnalysis.improvement || defaultImprovement;
        finalAiAdvice = parsedAnalysis.ai_advice || defaultAiAdvice;
      }
    } catch (aiError) {
      console.error("AI Analysis error, using expert system default:", aiError);
    }

    // Set the complete analysis result to state so the UI updates natively with actual reports
    setAiAnalysis({
      improvement: finalImprovement,
      ai_advice: finalAiAdvice
    });

    // 2. Save complete analytical data to Google Sheet immediately (Ensures no placeholder rows exist)
    try {
      const success = await saveAssessmentToGAS({
        fullName: userName,
        department: unit,
        position: position,
        staffName: isSelfAssessment ? 'ประเมินตนเอง' : testerName,
        experience: Number(userExperience) || 0,
        score: `${rawScore}/${activeQuestions.length} (${complianceRate}%)`,
        developmentPoint: finalImprovement,
        aiRecommendation: finalAiAdvice,
        sheetName: isSelfAssessment ? "self assessment" : "Identify"
      });

      if (success) {
        setSubmitStatus('success');
      } else {
        setSubmitStatus('error');
      }
    } catch (error) {
      console.error("Submission to Google Apps Script failed:", error);
      setSubmitStatus('error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const complianceRate = calculateCompliancePercentage();

  const chartData = [
    { name: 'สอดคล้อง (Compliance)', value: complianceRate, color: '#6366f1' }, // indigo-500
    { name: 'ความเสี่ยง (Gap)', value: 100 - complianceRate, color: '#f1f5f9' }, // slate-100
  ];

  const getStepIcon = (index: number) => {
    switch(index) {
      case 0: return <UserCheck size={24} />;
      case 1: return <ShieldCheck size={24} />;
      case 2: return <Beaker size={24} />;
      case 3: return <Stethoscope size={24} />;
      case 4: return <AlertCircle size={24} />;
      case 5: return <Droplet size={24} />;
      case 6: return <UserCheck size={24} />;
      case 7: return <ShieldCheck size={24} />;
      case 8: return <Beaker size={24} />;
      case 9: return <Stethoscope size={24} />;
      case 10: return <AlertCircle size={24} />;
      case 11: return <Droplet size={24} />;
      default: return <CheckCircle size={24} />;
    }
  };

  // Pre-assessment Form
  if (currentStep === -1) {
    return (
      <div className="max-w-xl mx-auto py-12">
        <div className="bg-white p-10 rounded-[3rem] shadow-2xl border border-slate-50 animate-fadeIn relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full -mr-16 -mt-16"></div>
          <div className="text-center mb-8 relative z-10">
            <div className="w-16 h-16 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-inner">
              <UserCheck size={32} />
            </div>
            <h2 className="text-2xl font-bold text-slate-800">
              {isSelfAssessment ? 'ข้อมูลผู้ประเมินตนเอง' : 'ข้อมูลผู้รับการประเมิน'}
            </h2>
            <p className="text-slate-500">
              {isSelfAssessment ? 'โปรดระบุข้อมูลส่วนตัวของท่านเพื่อบันทึกผลการประเมินตนเอง' : 'โปรดระบุข้อมูลเพื่อบันทึกผลการประเมินพฤติกรรม'}
            </p>
          </div>

          <form onSubmit={handleStart} className="space-y-6 relative z-10">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">
                {isSelfAssessment ? 'ชื่อ-นามสกุล ของตนเอง' : 'ชื่อ-นามสกุล ผู้รับการประเมิน'}
              </label>
              <input 
                required
                type="text" 
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="ระบุชื่อ-นามสกุล"
                className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-indigo-500 focus:bg-white outline-none transition-all"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">หน่วยงาน</label>
                <input 
                  required
                  type="text" 
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="เช่น ศัลยกรรมชาย"
                  className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-indigo-500 focus:bg-white outline-none transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">ตำแหน่ง</label>
                <select 
                  required
                  value={position}
                  onChange={(e) => setPosition(e.target.value)}
                  className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-indigo-500 focus:bg-white outline-none transition-all"
                >
                  <option value="" disabled>เลือกตำแหน่ง</option>
                  <option value="RN">RN</option>
                  <option value="PN">PN</option>
                  <option value="NA">NA</option>
                </select>
              </div>
            </div>
            {!isSelfAssessment && (
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">ชื่อเจ้าหน้าที่ผู้ประเมิน</label>
                <input 
                  required
                  type="text" 
                  value={testerName}
                  onChange={(e) => setTesterName(e.target.value)}
                  placeholder="ระบุชื่อเจ้าหน้าที่"
                  className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-indigo-500 focus:bg-white outline-none transition-all"
                />
              </div>
            )}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">อายุงาน (ปี)</label>
              <input 
                required
                type="number" 
                min="0"
                max="60"
                value={userExperience}
                onChange={(e) => setUserExperience(e.target.value)}
                placeholder="ระบุอายุงานเป็นตัวเลข"
                className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-indigo-500 focus:bg-white outline-none transition-all"
              />
            </div>
            <button 
              type="submit"
              className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-500/20 active:scale-95 cursor-pointer mt-4"
            >
              {isSelfAssessment ? 'เริ่มทำแบบประเมินตนเอง' : 'เริ่มการประเมิน'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const getBadgeIcon = (iconName: string, color: string) => {
    switch(iconName) {
      case 'Trophy': return <Trophy className={color} size={24} />;
      case 'Medal': return <Medal className={color} size={24} />;
      case 'ShieldCheck': return <ShieldCheck className={color} size={24} />;
      case 'Star': return <Star className={color} size={24} />;
      default: return <Zap className={color} size={24} />;
    }
  };

  if (showResult) {
    return (
      <div className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-slate-100 animate-fadeIn max-w-4xl mx-auto relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 rounded-full -mr-32 -mt-32"></div>
        <header className="text-center mb-8 relative z-10">
          <div className="w-16 h-16 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-4 shadow-inner">
            <BarChart2 size={32} />
          </div>
          <h2 className="text-3xl font-bold text-slate-800">
            {isSelfAssessment ? 'ผลการประเมินตนเอง' : 'ดัชนีความสอดคล้อง (Compliance Index)'}
          </h2>
          <p className="text-slate-500 font-medium">
            {isSelfAssessment 
              ? `ผู้ประเมินตนเอง: ${userName} (อายุงาน: ${userExperience} ปี)` 
              : `ผู้รับการประเมิน: ${userName} (ผู้ประเมิน: ${testerName}, อายุงาน: ${userExperience} ปี)`
            }
          </p>
          
          <div className="mt-4 flex items-center justify-center gap-4">
            <div className="bg-amber-50 px-4 py-2 rounded-full border border-amber-100 flex items-center gap-2">
              <Zap className="text-amber-500" size={18} />
              <span className="font-bold text-amber-700">{points} Points Earned</span>
            </div>
          </div>
        </header>

        {/* Badges Section */}
        {earnedBadges.length > 0 && (
          <div className="mb-10 relative z-10">
            <h4 className="text-center text-sm font-bold text-slate-400 uppercase tracking-widest mb-4">Badges Earned</h4>
            <div className="flex flex-wrap justify-center gap-4">
              {earnedBadges.map((badge) => (
                <div key={badge.id} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-3 animate-bounce-subtle">
                  <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center">
                    {getBadgeIcon(badge.icon, badge.color)}
                  </div>
                  <div>
                    <p className="font-bold text-slate-800 text-sm">{badge.name}</p>
                    <p className="text-[10px] text-slate-400">{badge.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        
        <div className="grid md:grid-cols-2 gap-10 items-center mb-10 relative z-10">
          <div className="h-64 relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={70}
                  outerRadius={95}
                  paddingAngle={5}
                  dataKey="value"
                  animationDuration={1500}
                >
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-5xl font-black text-slate-800 tracking-tighter">{complianceRate}%</span>
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em]">Compliance</span>
            </div>
          </div>

          <div className="space-y-6">
            <div className={`p-6 rounded-3xl border-2 ${complianceRate >= 90 ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'}`}>
              <div className="flex items-center gap-3 mb-3">
                {complianceRate >= 90 ? <ShieldCheck className="text-emerald-600" /> : <AlertCircle className="text-amber-600" />}
                <h4 className={`font-bold ${complianceRate >= 90 ? 'text-emerald-800' : 'text-amber-800'}`}>
                  {complianceRate >= 90 ? 'ระดับความปลอดภัยสูงมาก' : 'ต้องการการปรับปรุงพฤติกรรม'}
                </h4>
              </div>
              <div className="text-sm text-slate-600 leading-relaxed space-y-4">
                {aiAnalysis ? (
                  <>
                    <div>
                      <p className="font-bold text-slate-800">ประเด็นที่ควรพัฒนา:</p>
                      <p>{aiAnalysis.improvement}</p>
                    </div>
                    <div>
                      <p className="font-bold text-slate-800">คำแนะนำเชิงลึกจาก AI:</p>
                      <p>{aiAnalysis.ai_advice}</p>
                    </div>
                  </>
                ) : (
                  <div className="space-y-4 py-2 animate-pulse">
                    <div className="space-y-2">
                      <div className="h-4 bg-slate-200 rounded w-1/3"></div>
                      <div className="h-3 bg-slate-200 rounded w-full"></div>
                    </div>
                    <div className="space-y-2">
                      <div className="h-4 bg-slate-200 rounded w-1/2"></div>
                      <div className="h-3 bg-slate-200 rounded w-5/6"></div>
                      <div className="h-3 bg-slate-200 rounded w-4/5"></div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-4">
              {isSubmitting && (
                <div className="p-4 bg-indigo-50 text-indigo-700 rounded-2xl text-center font-bold flex items-center justify-center gap-2 animate-pulse">
                  <RotateCcw className="animate-spin" size={20} /> กำลังบันทึกข้อมูลอัตโนมัติ...
                </div>
              )}

              {submitStatus === 'success' && (
                <div className="p-4 bg-emerald-100 text-emerald-700 rounded-2xl text-center font-bold flex items-center justify-center gap-2">
                  <CheckCircle size={20} /> บันทึกข้อมูลลง Google Sheet สำเร็จ
                </div>
              )}

              {submitStatus === 'error' && (
                <div className="p-4 bg-rose-100 text-rose-700 rounded-2xl text-center font-bold flex flex-col gap-2">
                  <span>เกิดข้อผิดพลาดในการบันทึกข้อมูล</span>
                  <button 
                    onClick={handleSubmit}
                    className="text-xs underline font-normal hover:text-rose-900 transition-colors"
                  >
                    ลองใหม่อีกครั้ง
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-8 flex flex-col sm:flex-row gap-4 justify-center items-center relative z-10">
          <button 
            onClick={() => {
              setCurrentStep(-1);
              setAnswers([]);
              setShowResult(false);
              setSubmitStatus('idle');
              setTesterName(isSelfAssessment ? 'ประเมินตนเอง' : '');
            }}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-10 py-4 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 transition-all hover:shadow-lg active:scale-95"
          >
            <RotateCcw size={20} />
            {isSelfAssessment ? 'เริ่มทำประเมินตนเองใหม่' : 'เริ่มต้นประเมินใหม่'}
          </button>
          <p className="text-[10px] text-slate-400 max-w-[200px] text-center sm:text-left font-medium">
            *ผลการประเมินนี้อ้างอิงจาก Compliance Checklist งานพยาบาลศัลยกรรม NUH
          </p>
        </div>
      </div>
    );
  }

  const question = activeQuestions[currentStep];

  return (
    <div className="max-w-3xl mx-auto py-6">
      <div className="text-center mb-10">
        <h2 className="text-3xl font-black text-slate-800 mb-2 tracking-tight">
          {isSelfAssessment ? 'แบบประเมินตนเอง (Self-Assessment)' : 'แบบประเมินพฤติกรรม (Behavior Assessment)'}
        </h2>
        <p className="text-slate-500 font-medium">
          {isSelfAssessment 
            ? 'ทบทวนและตรวจสอบความสอดคล้องตามมาตรฐานการระบุตัวตนผู้ป่วยด้วยตนเอง' 
            : 'ตรวจสอบและรักษาระดับมาตรฐานพฤติกรรมการระบุตัวตนผู้ป่วยประจำทีม (Compliance Check)'
          } (SOP-SP-BQP-002-205-03)
        </p>
      </div>

      <div className="mb-12">
        <div className="flex justify-between items-center mb-4 px-2">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-indigo-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
              {getStepIcon(currentStep)}
            </div>
            <div>
              <p className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">Section {currentStep + 1}</p>
              <p className="text-slate-400 text-xs font-bold uppercase">Compliance Audit</p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-2xl font-black text-slate-800">{currentStep + 1}</span>
            <span className="text-slate-300 font-bold"> / {activeQuestions.length}</span>
          </div>
        </div>
        <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden border border-slate-200 shadow-inner">
          <div 
            className="bg-indigo-600 h-full transition-all duration-700 ease-out" 
            style={{ width: `${((currentStep + 1) / activeQuestions.length) * 100}%` }}
          ></div>
        </div>
      </div>

      <div className="bg-white p-10 rounded-[3rem] shadow-2xl shadow-indigo-900/5 border border-slate-50 animate-slideUp relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-2 bg-indigo-600"></div>
        <h3 className="text-2xl font-bold text-slate-800 mb-10 leading-snug relative z-10">
          {question.question}
        </h3>

        <div className="space-y-4 relative z-10">
          {question.options.map((option, index) => (
            <button
              key={index}
              onClick={() => handleAnswer(index)}
              className={`w-full text-left p-6 rounded-[1.5rem] border-2 transition-all duration-300 flex items-center justify-between group active:scale-[0.98] ${
                index === 0 
                ? 'bg-indigo-50/30 border-slate-100 hover:border-indigo-600 hover:bg-indigo-600 hover:text-white' 
                : 'bg-slate-50 border-slate-100 hover:border-slate-300 hover:bg-white'
              }`}
            >
              <span className="font-bold text-lg">{option}</span>
              <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center transition-colors group-hover:scale-110 ${
                index === 0 ? 'border-indigo-200 group-hover:border-white' : 'border-slate-200'
              }`}>
                <ArrowRight size={16} />
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-12 flex items-center justify-center gap-2 text-slate-400">
        <ShieldCheck size={14} className="text-indigo-400" />
        <p className="text-[10px] font-bold uppercase tracking-widest">Data Analysis & Safety Verification System</p>
      </div>
    </div>
  );
};

export default Assessment;
